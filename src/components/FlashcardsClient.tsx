"use client";

import React, { useMemo, useState } from "react";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { scheduleNextReview, type FsrsRating } from "@/lib/fsrs";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useSound } from "@/components/SoundProvider";
import { Bookmark, Plus, Shuffle, Sparkles } from "lucide-react";

export interface DeckRecord {
  id: string;
  title: string;
  category_slug: string;
  is_shared: boolean;
}

export interface FlashcardRecord {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  hint: string;
  difficulty_tag: "easy" | "medium" | "hard";
  bookmarked: boolean;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  last_review_at: string | null;
  due_at: string;
  source_type: "manual" | "ai_generated" | "curriculum";
}

export function FlashcardsClient({
  userId,
  initialDecks,
  initialCards,
}: {
  userId: string;
  initialDecks: DeckRecord[];
  initialCards: FlashcardRecord[];
}) {
  const { play } = useSound();
  const [decks, setDecks] = useState<DeckRecord[]>(initialDecks);
  const [cards, setCards] = useState<FlashcardRecord[]>(initialCards);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(initialDecks[0]?.id ?? "");
  const [reviewMode, setReviewMode] = useState<"due" | "all">("due");
  const [flipped, setFlipped] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [newDeckTitle, setNewDeckTitle] = useState("");
  const [newDeckCat, setNewDeckCat] = useState("numerical");
  const [frontText, setFrontText] = useState("");
  const [backText, setBackText] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const deckCards = useMemo(() => {
    const nowIso = new Date().toISOString();
    const list = cards.filter((c) => c.deck_id === selectedDeckId);
    if (reviewMode === "due") {
      return list.filter((c) => c.due_at <= nowIso);
    }
    return list;
  }, [cards, selectedDeckId, reviewMode]);

  const activeCard = deckCards[cardIndex] ?? null;

  const createDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("flashcard_decks")
      .insert({ user_id: userId, title: newDeckTitle.trim(), category_slug: newDeckCat })
      .select("id, title, category_slug, is_shared")
      .single();
    if (!error && data) {
      const rec = data as DeckRecord;
      setDecks((prev) => [...prev, rec]);
      setSelectedDeckId(rec.id);
      setNewDeckTitle("");
    }
  };

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeckId || !frontText.trim() || !backText.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("flashcards")
      .insert({
        deck_id: selectedDeckId,
        user_id: userId,
        front: frontText.trim(),
        back: backText.trim(),
        source_type: "manual",
      })
      .select("*")
      .single();
    if (!error && data) {
      setCards((prev) => [...prev, data as FlashcardRecord]);
      setFrontText("");
      setBackText("");
    }
  };

  const generateAiDeckCards = async () => {
    if (!selectedDeckId) return;
    const deck = decks.find((d) => d.id === selectedDeckId);
    setAiGenerating(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "coach",
          categorySlug: deck?.category_slug,
          prompt: `Generate exactly 5 high-yield CvSU entrance exam flashcards for the deck "${deck?.title ?? "General"}" in JSON array format: [{"front": "...", "back": "..."}]. Return ONLY the JSON array.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg(data.error || "AI card generation failed.");
        return;
      }
      const match = String(data.text).match(/\[[\s\S]*\]/);
      if (!match) {
        setFeedbackMsg("AI response did not return structured flashcards.");
        return;
      }
      const parsed = JSON.parse(match[0]) as Array<{ front: string; back: string }>;
      const supabase = createBrowserSupabaseClient();
      const rows = parsed.slice(0, 5).map((item) => ({
        deck_id: selectedDeckId,
        user_id: userId,
        front: String(item.front),
        back: String(item.back),
        source_type: "ai_generated",
      }));
      const { data: inserted } = await supabase.from("flashcards").insert(rows).select("*");
      if (inserted) {
        setCards((prev) => [...prev, ...(inserted as FlashcardRecord[])]);
        setFeedbackMsg(`Added ${inserted.length} AI-generated cards (${data.provider}).`);
      }
    } catch {
      setFeedbackMsg("Could not parse AI flashcards.");
    } finally {
      setAiGenerating(false);
    }
  };

  const rateCard = async (rating: FsrsRating) => {
    if (!activeCard) return;
    const next = scheduleNextReview(
      {
        stability: activeCard.stability,
        difficulty: activeCard.difficulty,
        reps: activeCard.reps,
        lapses: activeCard.lapses,
        lastReviewAt: activeCard.last_review_at,
        dueAt: activeCard.due_at,
      },
      rating
    );

    const supabase = createBrowserSupabaseClient();
    await Promise.all([
      supabase
        .from("flashcards")
        .update({
          stability: next.stability,
          difficulty: next.difficulty,
          reps: next.reps,
          lapses: next.lapses,
          last_review_at: next.lastReviewAt,
          due_at: next.dueAt,
        })
        .eq("id", activeCard.id),
      supabase.from("flashcard_reviews").insert({
        flashcard_id: activeCard.id,
        user_id: userId,
        rating,
        interval_days: next.intervalDays,
      }),
    ]);

    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              stability: next.stability,
              difficulty: next.difficulty,
              reps: next.reps,
              lapses: next.lapses,
              last_review_at: next.lastReviewAt,
              due_at: next.dueAt,
            }
          : c
      )
    );
    setFlipped(false);
    play(rating === "again" ? "wrong" : "correct");
    setCardIndex((idx) => (idx + 1 >= deckCards.length ? 0 : idx + 1));
    setFeedbackMsg(`Scheduled next review in ${next.intervalLabel}.`);
  };

  const toggleBookmark = async (card: FlashcardRecord) => {
    const supabase = createBrowserSupabaseClient();
    const next = !card.bookmarked;
    await supabase.from("flashcards").update({ bookmarked: next }).eq("id", card.id);
    setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, bookmarked: next } : c)));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          FSRS Spaced Repetition
        </p>
        <h1 className="text-2xl font-bold">Flashcards</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Decks Sidebar */}
        <div className="space-y-4">
          <div className="surface-card p-4 space-y-3">
            <h2 className="text-sm font-semibold">Your Decks</h2>
            {decks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Create your first deck below.</p>
            ) : (
              <ul className="space-y-1.5">
                {decks.map((d) => {
                  const count = cards.filter((c) => c.deck_id === d.id).length;
                  return (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeckId(d.id);
                          setCardIndex(0);
                          setFlipped(false);
                        }}
                        className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs ${
                          d.id === selectedDeckId
                            ? "bg-[var(--bg-tint)] font-semibold text-[var(--brand-primary)]"
                            : "hover:bg-[var(--bg-muted)]"
                        }`}
                      >
                        <span>{d.title}</span>
                        <span className="text-[var(--text-muted)]">{count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={createDeck} className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <input
                type="text"
                placeholder="New deck title..."
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                className="input-field text-xs"
              />
              <select
                value={newDeckCat}
                onChange={(e) => setNewDeckCat(e.target.value)}
                className="input-field text-xs"
              >
                {CURRICULUM_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortTitle}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-primary flex w-full items-center justify-center gap-1 py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Create Deck</span>
              </button>
            </form>
          </div>

          {selectedDeckId && (
            <form onSubmit={addCard} className="surface-card p-4 space-y-2">
              <h3 className="text-sm font-semibold">Add Card</h3>
              <input
                type="text"
                placeholder="Front (prompt / term)"
                value={frontText}
                onChange={(e) => setFrontText(e.target.value)}
                className="input-field text-xs"
              />
              <textarea
                rows={2}
                placeholder="Back (answer / shortcut)"
                value={backText}
                onChange={(e) => setBackText(e.target.value)}
                className="input-field text-xs"
              />
              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1 py-1.5 text-xs">
                  Add Card
                </button>
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={generateAiDeckCards}
                  className="btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{aiGenerating ? "..." : "AI +5"}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Review Stage */}
        <div className="surface-card p-6 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewMode("due");
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className={reviewMode === "due" ? "btn-primary px-3 py-1 text-xs" : "btn-secondary px-3 py-1 text-xs"}
              >
                Due Now
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewMode("all");
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className={reviewMode === "all" ? "btn-primary px-3 py-1 text-xs" : "btn-secondary px-3 py-1 text-xs"}
              >
                Full Deck
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
                setCardIndex(0);
                setFlipped(false);
              }}
              className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Shuffle</span>
            </button>
          </div>

          {activeCard ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>
                  Card {cardIndex + 1} of {deckCards.length} • {activeCard.source_type === "ai_generated" ? "AI-generated" : "Personal"}
                </span>
                <button type="button" onClick={() => toggleBookmark(activeCard)}>
                  <Bookmark
                    className={`h-4 w-4 ${activeCard.bookmarked ? "fill-[var(--accent-gold)] text-[var(--accent-gold)]" : "text-[var(--text-muted)]"}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  play("flip");
                  setFlipped(!flipped);
                }}
                className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-muted)] p-6 text-center"
              >
                <span className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {flipped ? "Answer" : "Prompt (click to reveal)"}
                </span>
                <p className="text-lg font-semibold text-[var(--text-primary)] whitespace-pre-wrap">
                  {flipped ? activeCard.back : activeCard.front}
                </p>
              </button>

              {flipped && (
                <div className="grid grid-cols-4 gap-2">
                  {(["again", "hard", "good", "easy"] as FsrsRating[]).map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => rateCard(rating)}
                      className="btn-secondary py-2 text-xs font-semibold capitalize"
                    >
                      {rating}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              {selectedDeckId
                ? reviewMode === "due"
                  ? "No cards due right now! Switch to Full Deck or add new cards."
                  : "This deck has no cards yet."
                : "Select or create a deck to start reviewing."}
            </div>
          )}

          {feedbackMsg && <p className="text-xs text-[var(--brand-primary)]">{feedbackMsg}</p>}
        </div>
      </div>
    </div>
  );
}
