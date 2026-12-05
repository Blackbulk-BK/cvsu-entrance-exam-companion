"use client";

import React, { useEffect, useState } from "react";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { HairoCatVector } from "@/components/VectorIllustrations";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { SpeakButton } from "@/components/SpeakButton";
import { extractQuizFromMessage, InteractiveChatQuiz } from "@/components/InteractiveChatQuiz";
import { useAppEnvironment } from "@/components/PwaManager";
import { Bot, BookmarkPlus, ClipboardList, Maximize2, Presentation, Printer, Send, Trash2, WifiOff } from "lucide-react";

interface SlideItem {
  heading: string;
  kind: string;
  bullets: string[];
  workedStep?: string;
  diagramHint?: string;
  practiceQuestion?: { question: string; answer: string };
}

interface GeneratedPresentation {
  title: string;
  objectives: string[];
  slides: SlideItem[];
}

interface ChatMsg {
  id?: string;
  role: "user" | "assistant";
  text: string;
  meta?: string;
}

const COACH_PRESETS = [
  "What should I study on December 5?",
  "Play a quick 3-question speed game with me!",
  "Explain this topic like I'm 12 with a fun analogy.",
  "Show 3 step-by-step worked examples.",
  "Show speed shortcuts and common exam traps.",
  "Recommend what I should study next based on my performance.",
];

const CONTEXT_KEY = "coach-main";

export function CoachClient({
  userId,
  initialCategory,
  savedPresentations,
}: {
  userId: string;
  initialCategory?: string;
  savedPresentations: Array<{ id: string; title: string; slides_json: GeneratedPresentation }>;
}) {
  const { isOnline } = useAppEnvironment();
  const [tab, setTab] = useState<"coach" | "slides">("coach");
  const [categorySlug, setCategorySlug] = useState(initialCategory || "numerical");
  const [includePerf, setIncludePerf] = useState(true);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const [slideTopic, setSlideTopic] = useState("Misaligned decimal operations");
  const [activePres, setActivePres] = useState<GeneratedPresentation | null>(
    savedPresentations[0]?.slides_json ?? null
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [fullscreenSlide, setFullscreenSlide] = useState(false);

  // Load persisted chat history automatically
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await fetch(`/api/chats?contextKey=${encodeURIComponent(CONTEXT_KEY)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(
            data.messages.map((m: { id: string; role: "user" | "assistant"; content: string; meta?: string }) => ({
              id: m.id,
              role: m.role,
              text: m.content,
              meta: m.meta,
            }))
          );
        }
      } catch {
        // Ignore
      }
    };
    void loadHistory();
  }, []);

  const persistMessage = async (role: "user" | "assistant", content: string, meta = "") => {
    try {
      await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contextKey: CONTEXT_KEY, role, content, meta }),
      });
    } catch {
      // Non-blocking
    }
  };

  const clearHistory = async () => {
    setMessages([]);
    await fetch(`/api/chats?contextKey=${encodeURIComponent(CONTEXT_KEY)}`, { method: "DELETE" });
  };

  const askCoach = async (customPrompt?: string, actionOverride: "coach" | "chat_quiz" = "coach") => {
    const q = (customPrompt ?? prompt).trim();
    if (!q || loading || !isOnline) return;
    setError(null);
    setSavedBanner(null);
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    if (!customPrompt) setPrompt("");
    setLoading(true);
    void persistMessage("user", q);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionOverride,
          categorySlug,
          prompt: q,
          includePerformanceContext: includePerf,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "AI Coach unavailable right now.");
        return;
      }
      const meta = `${data.sourceLabel} • ${data.provider} (${data.model})${data.fallbackUsed ? " [fallback]" : ""}`;
      setMessages((prev) => [...prev, { role: "assistant", text: data.text, meta }]);
      void persistMessage("assistant", data.text, meta);
    } catch {
      setError("Network error contacting AI Coach.");
    } finally {
      setLoading(false);
    }
  };

  const saveReplyToLearnings = async (text: string) => {
    const supabase = createBrowserSupabaseClient();
    const { error: err } = await supabase.from("saved_learnings").insert({
      user_id: userId,
      title: `AI Coach Note: ${categorySlug.toUpperCase()}`,
      category_slug: categorySlug,
      content: text,
      tags: ["ai-coach"],
      importance: "medium",
    });
    if (!err) {
      setSavedBanner("Saved response to Saved Learnings.");
    }
  };

  const generatePresentation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideTopic.trim() || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "presentation",
          categorySlug,
          prompt: slideTopic.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate slides.");
        return;
      }
      const parsed = JSON.parse(data.text) as GeneratedPresentation;
      setActivePres(parsed);
      setSlideIndex(0);

      const supabase = createBrowserSupabaseClient();
      await supabase.from("lesson_presentations").insert({
        user_id: userId,
        title: parsed.title || slideTopic.trim(),
        topic_prompt: slideTopic.trim(),
        category_slug: categorySlug,
        slides_json: parsed,
      });
    } catch {
      setError("Could not parse presentation slides from AI response.");
    } finally {
      setLoading(false);
    }
  };

  const currentSlide = activePres?.slides?.[slideIndex];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <HairoCatVector className="h-14 w-14 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Meet Hairo • Auto-Saved AI Chat &amp; Interactive Quizzes
            </p>
            <h1 className="text-2xl font-extrabold">Hairo AI Tutor &amp; Lesson Slides</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("coach")}
            className={tab === "coach" ? "btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs" : "btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs"}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Hairo AI Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("slides")}
            className={tab === "slides" ? "btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs" : "btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs"}
          >
            <Presentation className="h-3.5 w-3.5" />
            <span>Presentation Generator</span>
          </button>
        </div>
      </div>

      {!isOnline && (
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/50 p-3 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Hairo AI Chat &amp; Lesson Slides require internet. Switch to Learning Modules, 31-Day Plan, or Quizzes to study offline!</span>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {tab === "coach" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="surface-card p-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Target Exam Domain
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="input-field text-sm"
              >
                {CURRICULUM_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={includePerf}
                onChange={(e) => setIncludePerf(e.target.checked)}
              />
              <span>Allow AI Coach to read my recent quiz performance</span>
            </label>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Quick Prompts &amp; Chat Quiz
              </p>
              <button
                type="button"
                disabled={loading || !isOnline}
                onClick={() =>
                  void askCoach(
                    `Create an interactive quiz tab for ${categorySlug} with letter choices, checkboxes, and a word question!`,
                    "chat_quiz"
                  )
                }
                className="btn-primary flex w-full items-center justify-center gap-1.5 py-2 text-xs bg-blue-600 hover:bg-blue-700"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Generate Quiz Tab in Chat</span>
              </button>
              {COACH_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loading || !isOnline}
                  onClick={() => void askCoach(preset)}
                  className="btn-secondary block w-full px-2.5 py-1.5 text-left text-xs"
                >
                  {preset}
                </button>
              ))}
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => void clearHistory()}
                className="btn-secondary flex w-full items-center justify-center gap-1.5 py-1.5 text-xs text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Saved Chat</span>
              </button>
            )}
          </div>

          <div className="surface-card p-5 lg:col-span-2 flex flex-col justify-between min-h-[460px]">
            <div className="space-y-4 overflow-y-auto max-h-[520px] pr-1">
              {messages.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Select a quick prompt or ask any question about CvSU entrance exam concepts, schedule dates (like December 5), or practice items. Your chat saves automatically!
                </p>
              ) : (
                messages.map((m, idx) => {
                  const parsedQuiz = m.role === "assistant" ? extractQuizFromMessage(m.text) : null;
                  return (
                    <div
                      key={m.id ?? idx}
                      className={`rounded-xl p-3.5 text-sm ${
                        m.role === "user"
                          ? "bg-[var(--bg-tint)] ml-6 sm:ml-10 font-medium"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] mr-2 sm:mr-6"
                      }`}
                    >
                      {m.role === "assistant" && parsedQuiz ? (
                        <>
                          {parsedQuiz.cleanMarkdown && <MarkdownMessage content={parsedQuiz.cleanMarkdown} />}
                          {parsedQuiz.quiz && (
                            <InteractiveChatQuiz
                              quiz={parsedQuiz.quiz}
                              disabled={!isOnline || loading}
                              onSubmitToHairo={(summary) => void askCoach(summary)}
                            />
                          )}
                        </>
                      ) : (
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      )}

                      {m.role === "assistant" && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                          <span>Hairo • {m.meta}</span>
                          <div className="flex items-center gap-2">
                            <SpeakButton text={parsedQuiz?.cleanMarkdown || m.text} label="Listen" />
                            <button
                              type="button"
                              onClick={() => void saveReplyToLearnings(m.text)}
                              className="flex items-center gap-1 font-semibold text-[var(--brand-primary)] hover:underline"
                            >
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {savedBanner && <p className="mt-2 text-xs text-[var(--success)]">{savedBanner}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askCoach();
              }}
              className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <input
                type="text"
                disabled={!isOnline}
                placeholder={isOnline ? "Ask Hairo (or type 'quiz me')..." : "Offline — Hairo requires internet"}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="input-field text-sm"
              />
              <button
                type="submit"
                disabled={loading || !isOnline}
                className="btn-primary flex items-center gap-1.5 px-4 text-sm shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>{loading ? "Thinking..." : "Send"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === "slides" && (
        <div className="space-y-4">
          <form onSubmit={generatePresentation} className="surface-card p-4 flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="e.g., Create a presentation about misaligned decimal operations"
              value={slideTopic}
              onChange={(e) => setSlideTopic(e.target.value)}
              className="input-field flex-1 min-w-[240px] text-sm"
            />
            <button type="submit" disabled={loading} className="btn-primary px-4 py-2 text-sm">
              {loading ? "Generating Slides..." : "Generate Presentation"}
            </button>
          </form>

          {activePres && currentSlide && (
            <div
              className={`surface-card p-6 space-y-5 ${
                fullscreenSlide ? "fixed inset-0 z-50 rounded-none overflow-y-auto" : ""
              }`}
            >
              <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
                    AI-generated Lesson Slides • Slide {slideIndex + 1} / {activePres.slides.length}
                  </span>
                  <h2 className="text-lg font-bold">{activePres.title}</h2>
                </div>
                <div className="flex gap-2">
                  <SpeakButton
                    text={`${currentSlide.heading}. ${(currentSlide.bullets ?? []).join(". ")}`}
                    label="Read Slide"
                  />
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreenSlide(!fullscreenSlide)}
                    className="btn-secondary flex items-center gap-1 px-2.5 py-1.5 text-xs"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>{fullscreenSlide ? "Exit" : "Full Screen"}</span>
                  </button>
                </div>
              </div>

              <div className="min-h-[260px] space-y-4 py-2">
                <span className="inline-block rounded bg-[var(--bg-tint)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--brand-primary)]">
                  {currentSlide.kind}
                </span>
                <h3 className="text-2xl font-bold text-[var(--brand-primary)]">{currentSlide.heading}</h3>
                <ul className="list-disc space-y-2 pl-5 text-base text-[var(--text-primary)]">
                  {currentSlide.bullets?.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                {currentSlide.workedStep && (
                  <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-sm">
                    <strong>Worked Example:</strong> {currentSlide.workedStep}
                  </div>
                )}
                {currentSlide.practiceQuestion && (
                  <div className="rounded border border-[var(--brand-secondary)] bg-[var(--bg-tint)] p-3 text-sm space-y-1">
                    <p className="font-semibold">Practice Check: {currentSlide.practiceQuestion.question}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Answer: {currentSlide.practiceQuestion.answer}
                    </p>
                  </div>
                )}
              </div>

              <div className="no-print flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Previous Slide
                </button>
                <div className="flex gap-1">
                  {activePres.slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIndex(i)}
                      className={`h-2.5 w-2.5 rounded-full ${
                        i === slideIndex ? "bg-[var(--brand-primary)]" : "bg-[var(--border-strong)]"
                      }`}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={slideIndex >= activePres.slides.length - 1}
                  onClick={() => setSlideIndex((i) => Math.min(activePres.slides.length - 1, i + 1))}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  Next Slide
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
