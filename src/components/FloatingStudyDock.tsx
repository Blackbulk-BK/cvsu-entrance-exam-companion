"use client";

import React, { useEffect, useState } from "react";
import { Bot, Highlighter, Plus, Send, StickyNote, Trash2, WifiOff, X } from "lucide-react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { SpeakButton } from "@/components/SpeakButton";
import { HairoCatVector } from "@/components/VectorIllustrations";
import { useAppEnvironment } from "@/components/PwaManager";
import { extractQuizFromMessage, InteractiveChatQuiz } from "@/components/InteractiveChatQuiz";

interface FloatingHighlightNote {
  id: string;
  title: string;
  content_markdown: string;
  highlights: string[];
  tags: string[];
}

export function FloatingStudyDock() {
  const { isOnline } = useAppEnvironment();
  const [openPanel, setOpenPanel] = useState<"none" | "notes" | "ai">("none");

  // Floating AI state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiMessages, setAiMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (openPanel !== "ai" || aiMessages.length > 0) return;
    const load = async () => {
      try {
        const res = await fetch("/api/chats?contextKey=floating-dock");
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setAiMessages(
            data.messages.map((m: { role: "user" | "assistant"; content: string }) => ({
              role: m.role,
              text: m.content,
            }))
          );
        }
      } catch {
        // Ignore
      }
    };
    void load();
  }, [openPanel, aiMessages.length]);

  // Floating Digital Notes + Highlights state
  const [notes, setNotes] = useState<FloatingHighlightNote[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string>("");
  const [newHighlight, setNewHighlight] = useState("");
  const [importance, setImportance] = useState<"high" | "medium" | "low">("high");
  const [quickTitle, setQuickTitle] = useState("");
  const [noteStatus, setNoteStatus] = useState<string | null>(null);

  useEffect(() => {
    if (openPanel !== "notes" || !isSupabaseConfigured()) return;
    const loadNotes = async () => {
      const supabase = createBrowserSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("notes")
        .select("id, title, content_markdown, highlights, tags")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(12);
      if (data) {
        setNotes(data as FloatingHighlightNote[]);
        if (!selectedNoteId && data[0]) {
          setSelectedNoteId(data[0].id);
        }
      }
    };
    void loadNotes();
  }, [openPanel, selectedNoteId]);

  const activeNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  const createQuickNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !isSupabaseConfigured()) return;
    const supabase = createBrowserSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("notes")
      .insert({
        user_id: user.id,
        title: quickTitle.trim(),
        tags: [`importance:${importance}`],
        highlights: [],
        content_markdown: "",
      })
      .select("id, title, content_markdown, highlights, tags")
      .single();
    if (data) {
      const created = data as FloatingHighlightNote;
      setNotes((prev) => [created, ...prev]);
      setSelectedNoteId(created.id);
      setQuickTitle("");
      setNoteStatus("Created floating note.");
    }
  };

  const addHighlightToNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !newHighlight.trim() || !isSupabaseConfigured()) return;
    const tagged = `[${importance.toUpperCase()}] ${newHighlight.trim()}`;
    const updatedHighlights = [tagged, ...(activeNote.highlights ?? [])];
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase
      .from("notes")
      .update({
        highlights: updatedHighlights,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeNote.id);
    if (!error) {
      setNotes((prev) =>
        prev.map((n) => (n.id === activeNote.id ? { ...n, highlights: updatedHighlights } : n))
      );
      setNewHighlight("");
      setNoteStatus("Highlight saved.");
    }
  };

  const removeHighlight = async (idx: number) => {
    if (!activeNote) return;
    const next = (activeNote.highlights ?? []).filter((_, i) => i !== idx);
    const supabase = createBrowserSupabaseClient();
    await supabase
      .from("notes")
      .update({ highlights: next, updated_at: new Date().toISOString() })
      .eq("id", activeNote.id);
    setNotes((prev) => prev.map((n) => (n.id === activeNote.id ? { ...n, highlights: next } : n)));
  };

  const askGlobalAi = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const q = (customPrompt ?? aiPrompt).trim();
    if (!q || aiLoading || !isOnline) return;
    setAiMessages((prev) => [...prev, { role: "user", text: q }]);
    if (!customPrompt) setAiPrompt("");
    setAiLoading(true);
    void fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contextKey: "floating-dock", role: "user", content: q }),
    }).catch(() => {});

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "coach",
          prompt: q,
          includePerformanceContext: true,
        }),
      });
      const data = await res.json();
      const reply = res.ok ? data.text : data.error || "AI assistant unavailable.";
      setAiMessages((prev) => [...prev, { role: "assistant", text: reply }]);
      if (res.ok) {
        void fetch("/api/chats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contextKey: "floating-dock", role: "assistant", content: reply }),
        }).catch(() => {});
      }
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Network error contacting AI assistant." },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Pills */}
      <div className="no-print fixed bottom-16 right-3 z-40 flex items-center gap-2 lg:bottom-4 lg:right-4">
        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === "notes" ? "none" : "notes")}
          className="btn-secondary flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-md border-amber-400"
          aria-label="Toggle Floating Digital Notes"
        >
          <Highlighter className="h-4 w-4 text-amber-500" />
          <span>Highlights</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === "ai" ? "none" : "ai")}
          className="btn-primary flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-md bg-blue-600 hover:bg-blue-700"
          aria-label="Toggle Hairo AI Assistant"
        >
          <Bot className="h-4 w-4" />
          <span>Ask Hairo</span>
        </button>
      </div>

      {/* Floating Digital Notes Panel */}
      {openPanel === "notes" && (
        <div className="no-print fixed inset-x-3 bottom-28 z-50 sm:inset-x-auto sm:right-4 lg:bottom-16 sm:w-[400px] surface-card shadow-xl p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center gap-1.5">
              <StickyNote className="h-4 w-4 text-[var(--brand-primary)]" />
              <h2 className="text-sm font-bold">Floating Notes &amp; Highlights</h2>
            </div>
            <button type="button" onClick={() => setOpenPanel("none")} aria-label="Close">
              <X className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          </div>

          <form onSubmit={createQuickNote} className="flex gap-1.5">
            <input
              type="text"
              placeholder="New note title..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="input-field text-xs"
            />
            <button type="submit" className="btn-secondary px-2.5 py-1 text-xs shrink-0" aria-label="Create note">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>

          {notes.length > 0 && (
            <select
              value={selectedNoteId}
              onChange={(e) => setSelectedNoteId(e.target.value)}
              className="input-field text-xs"
            >
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          )}

          {activeNote && (
            <>
              <form onSubmit={addHighlightToNote} className="space-y-2">
                <div className="flex gap-1.5">
                  <select
                    value={importance}
                    onChange={(e) => setImportance(e.target.value as "high" | "medium" | "low")}
                    className="input-field text-xs w-28 shrink-0"
                  >
                    <option value="high">High Imp.</option>
                    <option value="medium">Med Imp.</option>
                    <option value="low">Low Imp.</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Add important point or highlight..."
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
                <button type="submit" className="btn-primary w-full py-1.5 text-xs">
                  Make Highlight
                </button>
              </form>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {(activeNote.highlights ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No highlights yet on this note. Add key formulas, rules, or priorities above.
                  </p>
                ) : (
                  (activeNote.highlights ?? []).map((hl, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 rounded border-l-4 border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] px-2.5 py-1.5 text-xs"
                    >
                      <span>{hl}</span>
                      <button
                        type="button"
                        onClick={() => void removeHighlight(idx)}
                        className="text-[var(--text-muted)] hover:text-[var(--danger)]"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {noteStatus && <p className="text-[11px] text-[var(--brand-primary)]">{noteStatus}</p>}
        </div>
      )}

      {/* Floating AI Assistant Panel */}
      {openPanel === "ai" && (
        <div className="no-print fixed inset-x-3 bottom-28 z-50 sm:inset-x-auto sm:right-4 lg:bottom-16 sm:w-[400px] surface-card shadow-xl p-4 space-y-3 max-h-[70vh] flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center gap-2">
              <HairoCatVector className="h-8 w-8 shrink-0" />
              <h2 className="text-sm font-bold">Hairo AI (Schedule &amp; Quiz Access)</h2>
            </div>
            <button type="button" onClick={() => setOpenPanel("none")} aria-label="Close">
              <X className="h-4 w-4 text-[var(--text-muted)]" />
            </button>
          </div>

          {!isOnline && (
            <div className="rounded-lg border border-amber-400 bg-amber-50 dark:bg-amber-950/50 p-2 text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Hairo AI is offline. Connect to internet to chat.</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 min-h-[160px] max-h-[45vh]">
            {aiMessages.length === 0 ? (
              <div className="space-y-2 text-xs text-[var(--text-secondary)]">
                <p>Ask me anything about your 31-day plan, exam topics, or progress:</p>
                <button
                  type="button"
                  onClick={() => setAiPrompt("What should I study in December 5?")}
                  className="btn-secondary block w-full text-left px-2.5 py-1.5 text-xs"
                >
                  &ldquo;What should I study in December 5?&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() => setAiPrompt("What is my weakest topic based on my records?")}
                  className="btn-secondary block w-full text-left px-2.5 py-1.5 text-xs"
                >
                  &ldquo;What is my weakest topic based on my records?&rdquo;
                </button>
              </div>
            ) : (
              aiMessages.map((m, idx) => {
                const parsedQuiz = m.role === "assistant" ? extractQuizFromMessage(m.text) : null;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg p-2.5 text-xs ${
                      m.role === "user"
                        ? "bg-[var(--bg-tint)] ml-6 font-medium"
                        : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] mr-2"
                    }`}
                  >
                    {m.role === "assistant" && parsedQuiz ? (
                      <>
                        {parsedQuiz.cleanMarkdown && <MarkdownMessage content={parsedQuiz.cleanMarkdown} />}
                        {parsedQuiz.quiz && (
                          <InteractiveChatQuiz
                            quiz={parsedQuiz.quiz}
                            disabled={!isOnline || aiLoading}
                            onSubmitToHairo={(summary) => void askGlobalAi(undefined, summary)}
                          />
                        )}
                        <div className="mt-1.5 flex justify-end border-t border-[var(--border-subtle)] pt-1">
                          <SpeakButton text={parsedQuiz.cleanMarkdown || m.text} label="Listen" />
                        </div>
                      </>
                    ) : (
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={(e) => void askGlobalAi(e)} className="flex gap-1.5 border-t border-[var(--border-subtle)] pt-2">
            <input
              type="text"
              disabled={!isOnline}
              placeholder={isOnline ? "Ask Hairo anything..." : "Offline — AI locked"}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="input-field text-xs"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiPrompt.trim() || !isOnline}
              className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{aiLoading ? "..." : "Ask"}</span>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
