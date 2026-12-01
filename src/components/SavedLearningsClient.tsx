"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { BookmarkCheck, Search, Sparkles } from "lucide-react";

export interface SavedLearningRecord {
  id: string;
  title: string;
  category_slug: string;
  content: string;
  ai_summary: string | null;
  tags: string[];
  importance: "low" | "medium" | "high";
  saved_date: string;
}

export interface ReflectionRecord {
  id: string;
  category_slug: string | null;
  learned_today: string;
  easy_part: string;
  difficult_part: string;
  mistakes_made: string;
  review_again: string;
  confidence_level: number;
  ai_feedback: string | null;
  created_at: string;
}

export function SavedLearningsClient({
  userId,
  initialLearnings,
  initialReflections,
}: {
  userId: string;
  initialLearnings: SavedLearningRecord[];
  initialReflections: ReflectionRecord[];
}) {
  const [tab, setTab] = useState<"learnings" | "reflections">("learnings");
  const [learnings, setLearnings] = useState<SavedLearningRecord[]>(initialLearnings);
  const [reflections, setReflections] = useState<ReflectionRecord[]>(initialReflections);

  // Saved Learning form
  const [title, setTitle] = useState("");
  const [catSlug, setCatSlug] = useState("numerical");
  const [content, setContent] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [tags, setTags] = useState("");
  const [importance, setImportance] = useState<"low" | "medium" | "high">("medium");
  const [searchQuery, setSearchQuery] = useState("");
  const [summarizing, setSummarizing] = useState(false);

  // Reflection form
  const [refCat, setRefCat] = useState("numerical");
  const [learnedToday, setLearnedToday] = useState("");
  const [easyPart, setEasyPart] = useState("");
  const [difficultPart, setDifficultPart] = useState("");
  const [mistakesMade, setMistakesMade] = useState("");
  const [reviewAgain, setReviewAgain] = useState("");
  const [confidence, setConfidence] = useState(3);
  const [savingRef, setSavingRef] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return learnings.filter(
      (l) =>
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.content.toLowerCase().includes(q) ||
        l.category_slug.toLowerCase().includes(q)
    );
  }, [learnings, searchQuery]);

  const generateSummary = async () => {
    if (!content.trim()) return;
    setSummarizing(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "saved_learning_summary", prompt: content }),
      });
      const data = await res.json();
      if (res.ok && data.text) setAiSummary(data.text);
    } finally {
      setSummarizing(false);
    }
  };

  const saveLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("saved_learnings")
      .insert({
        user_id: userId,
        title: title.trim(),
        category_slug: catSlug,
        content: content.trim(),
        ai_summary: aiSummary.trim() || null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        importance,
      })
      .select("*")
      .single();

    if (data) {
      setLearnings((prev) => [data as SavedLearningRecord, ...prev]);
      setTitle("");
      setContent("");
      setAiSummary("");
      setTags("");
    }
  };

  const saveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!learnedToday.trim()) return;
    setSavingRef(true);
    try {
      let aiFeedback: string | null = null;
      try {
        const aiRes = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reflection_feedback",
            prompt: `Learned: ${learnedToday}\nDifficult: ${difficultPart}\nMistakes: ${mistakesMade}\nConfidence: ${confidence}/5`,
          }),
        });
        if (aiRes.ok) {
          const d = await aiRes.json();
          aiFeedback = d.text;
        }
      } catch {
        // Non-AI fallback: save user reflection even if AI is unavailable
      }

      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase
        .from("learning_reflections")
        .insert({
          user_id: userId,
          category_slug: refCat,
          learned_today: learnedToday.trim(),
          easy_part: easyPart.trim(),
          difficult_part: difficultPart.trim(),
          mistakes_made: mistakesMade.trim(),
          review_again: reviewAgain.trim(),
          confidence_level: confidence,
          ai_feedback: aiFeedback,
        })
        .select("*")
        .single();

      if (data) {
        setReflections((prev) => [data as ReflectionRecord, ...prev]);
        setLearnedToday("");
        setEasyPart("");
        setDifficultPart("");
        setMistakesMade("");
        setReviewAgain("");
      }
    } finally {
      setSavingRef(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Personal Learning Archive
          </p>
          <h1 className="text-2xl font-bold">Save What You Learn &amp; Reflections</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("learnings")}
            className={tab === "learnings" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            Saved Learnings ({learnings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("reflections")}
            className={tab === "reflections" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            Study Reflections ({reflections.length})
          </button>
        </div>
      </div>

      {tab === "learnings" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={saveLearning} className="surface-card p-5 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-1.5">
              <BookmarkCheck className="h-4 w-4 text-[var(--brand-primary)]" />
              <span>Save New Learning</span>
            </h2>
            <input
              type="text"
              required
              placeholder="Title (e.g., Distributive 96 x 67 trick)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="input-field text-xs">
                {CURRICULUM_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortTitle}
                  </option>
                ))}
              </select>
              <select
                value={importance}
                onChange={(e) => setImportance(e.target.value as "low" | "medium" | "high")}
                className="input-field text-xs"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
            <textarea
              rows={4}
              required
              placeholder="What you learned, worked examples, or formulas..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input-field text-xs"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-muted)]">Editable AI summary (optional)</span>
              <button
                type="button"
                disabled={summarizing}
                onClick={generateSummary}
                className="btn-secondary flex items-center gap-1 px-2 py-1 text-[11px]"
              >
                <Sparkles className="h-3 w-3" />
                <span>{summarizing ? "..." : "Draft AI Summary"}</span>
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="AI summary (you can edit freely)..."
              value={aiSummary}
              onChange={(e) => setAiSummary(e.target.value)}
              className="input-field text-xs"
            />
            <input
              type="text"
              placeholder="Tags (comma-separated)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="input-field text-xs"
            />
            <button type="submit" className="btn-primary w-full py-2 text-xs">
              Save Learning Entry
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Filter saved learnings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field text-xs"
              />
            </div>
            {filtered.length === 0 ? (
              <div className="surface-card p-6 text-sm text-[var(--text-muted)]">
                No saved learnings yet. Capture key rules, formulas, and corrections as you study.
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => (
                  <div key={item.id} className="surface-card p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[var(--brand-primary)]">{item.title}</h3>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="uppercase">{item.importance}</span>
                        <span>• {item.saved_date}</span>
                        <Link href="/modules" className="text-[var(--brand-primary)] hover:underline">
                          Reopen {item.category_slug} module
                        </Link>
                      </div>
                    </div>
                    <p className="text-xs whitespace-pre-wrap text-[var(--text-primary)]">{item.content}</p>
                    {item.ai_summary && (
                      <div className="rounded bg-[var(--bg-muted)] p-2.5 text-xs text-[var(--text-secondary)]">
                        <strong>Summary:</strong> {item.ai_summary}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "reflections" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveReflection} className="surface-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Post-Study Reflection</h2>
            <select value={refCat} onChange={(e) => setRefCat(e.target.value)} className="input-field text-xs">
              {CURRICULUM_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="1. What did you learn today?"
              value={learnedToday}
              onChange={(e) => setLearnedToday(e.target.value)}
              className="input-field text-xs"
            />
            <input
              type="text"
              placeholder="2. What was easy to understand?"
              value={easyPart}
              onChange={(e) => setEasyPart(e.target.value)}
              className="input-field text-xs"
            />
            <input
              type="text"
              placeholder="3. What was difficult?"
              value={difficultPart}
              onChange={(e) => setDifficultPart(e.target.value)}
              className="input-field text-xs"
            />
            <input
              type="text"
              placeholder="4. What mistakes did you make?"
              value={mistakesMade}
              onChange={(e) => setMistakesMade(e.target.value)}
              className="input-field text-xs"
            />
            <input
              type="text"
              placeholder="5. What should you review again?"
              value={reviewAgain}
              onChange={(e) => setReviewAgain(e.target.value)}
              className="input-field text-xs"
            />
            <div>
              <label className="mb-1 block text-xs font-medium">
                6. Confidence level ({confidence} / 5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <button type="submit" disabled={savingRef} className="btn-primary w-full py-2 text-xs">
              {savingRef ? "Saving Reflection..." : "Save Private Reflection"}
            </button>
          </form>

          <div className="space-y-3">
            {reflections.length === 0 ? (
              <div className="surface-card p-6 text-sm text-[var(--text-muted)]">
                No reflections saved yet.
              </div>
            ) : (
              reflections.map((r) => (
                <div key={r.id} className="surface-card p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{r.category_slug ?? "General"} • Confidence {r.confidence_level}/5</span>
                    <span className="text-[var(--text-muted)]">{r.created_at.slice(0, 10)}</span>
                  </div>
                  <p><strong>Learned:</strong> {r.learned_today}</p>
                  {r.difficult_part && <p><strong>Difficult:</strong> {r.difficult_part}</p>}
                  {r.mistakes_made && <p><strong>Mistakes:</strong> {r.mistakes_made}</p>}
                  {r.ai_feedback && (
                    <div className="rounded bg-[var(--bg-muted)] p-2.5 text-[var(--text-secondary)]">
                      <strong>AI Pattern Suggestion:</strong> {r.ai_feedback}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
