"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CURRICULUM_CATEGORIES,
  EXAM_DAY_CHECKLIST,
  type CategorySlug,
  type StudyPlanDay,
} from "@/lib/curriculum/data";
import { formatReadableDate } from "@/lib/manila-time";
import { generateQuestionsForCategory } from "@/lib/assessment/generators";
import type { AssessmentQuestion } from "@/lib/assessment/types";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AudioOverviewPlayer } from "@/components/AudioOverviewPlayer";
import { CoachMascotVector, DomainVectorBadge } from "@/components/VectorIllustrations";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { SpeakButton } from "@/components/SpeakButton";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Pause,
  Play,
  Send,
  X,
} from "lucide-react";

export function DayStudyWorkspace({
  userId,
  day,
  onClose,
  onCompleteDay,
}: {
  userId: string;
  day: StudyPlanDay;
  onClose: () => void;
  onCompleteDay: (dateKey: string) => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<"lesson" | "tutor" | "drill">("lesson");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [startedAt] = useState(() => new Date().toISOString());
  const elapsedRef = useRef(0);
  const savedSecondsRef = useRef(0);

  // Auto-saved AI Tutor chat for this specific date
  const contextKey = `day-${day.date}`;
  const [tutorInput, setTutorInput] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);

  const primaryCategory: CategorySlug | "mixed" =
    day.categorySlugs.length === 1 ? day.categorySlugs[0] : day.categorySlugs.length > 1 ? "mixed" : "numerical";
  const [drillQuestions, setDrillQuestions] = useState<AssessmentQuestion[]>(() =>
    generateQuestionsForCategory(primaryCategory, 5)
  );
  const [drillAnswers, setDrillAnswers] = useState<Record<string, string>>({});

  const [takeaway, setTakeaway] = useState("");
  const [savingComplete, setSavingComplete] = useState(false);

  const relevantCategories = useMemo(() => {
    if (day.categorySlugs.length === 0) return [];
    return CURRICULUM_CATEGORIES.filter((c) => day.categorySlugs.includes(c.slug));
  }, [day.categorySlugs]);

  const lessonSummaryText = useMemo(() => {
    const catText = relevantCategories
      .map(
        (c) =>
          `${c.title}. Strategy: ${c.strategyName} (${c.strategySummary}). Key subtopics: ${c.subtopics
            .map((s) => `${s.title}: ${s.keyRules.join(" ")} Example: ${s.workedExample.prompt} -> ${s.workedExample.answer}`)
            .join(" | ")}`
      )
      .join("\n");
    return `Day ${day.dayNumber}: ${day.title}. Objectives: ${day.objectives.join(" ")}. Drill: ${day.actionableDrill}.\n${catText}`;
  }, [day, relevantCategories]);

  // Load saved chat history & restore any prior in-progress drill/time checkpoint
  useEffect(() => {
    const loadSaved = async () => {
      try {
        const res = await fetch(`/api/chats?contextKey=${encodeURIComponent(contextKey)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            setMessages(
              data.messages.map((m: { role: "user" | "assistant"; content: string }) => ({
                role: m.role,
                text: m.content,
              }))
            );
          }
        }
      } catch {
        // Ignore
      }
    };
    void loadSaved();
  }, [contextKey]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) setTimerRunning(false);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => {
        const next = s + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Auto-save active study progress every 45 seconds so progress is never lost
  useEffect(() => {
    const interval = window.setInterval(async () => {
      const delta = elapsedRef.current - savedSecondsRef.current;
      if (delta < 30) return;
      try {
        const supabase = createBrowserSupabaseClient();
        await supabase.from("study_sessions").insert({
          user_id: userId,
          mode: "custom",
          category_slug: day.categorySlugs[0] ?? null,
          scheduled_date: day.date,
          active_seconds: delta,
          notes: `Auto-saved progress: ${day.title}`,
          started_at: startedAt,
          ended_at: new Date().toISOString(),
        });
        savedSecondsRef.current = elapsedRef.current;
      } catch {
        // Non-blocking
      }
    }, 45_000);
    return () => window.clearInterval(interval);
  }, [day, startedAt, userId]);

  const persistChat = async (role: "user" | "assistant", content: string) => {
    try {
      await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contextKey, role, content }),
      });
    } catch {
      // Non-blocking
    }
  };

  const askTutor = async (customPrompt?: string) => {
    const q = (customPrompt ?? tutorInput).trim();
    if (!q || tutorLoading) return;
    setTutorError(null);
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    if (!customPrompt) setTutorInput("");
    setTutorLoading(true);
    void persistChat("user", q);

    try {
      const contextPrefix = `We are studying Day ${day.dayNumber} (${day.date}): "${day.title}". Objectives: ${day.objectives.join(" ")} Actionable drill: ${day.actionableDrill}.`;
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "coach",
          categorySlug: day.categorySlugs[0] ?? "numerical",
          prompt: `${contextPrefix}\n\nStudent request: ${q}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTutorError(data.error || "AI Tutor is temporarily unavailable.");
        return;
      }
      setMessages((prev) => [...prev, { role: "assistant", text: data.text }]);
      void persistChat("assistant", data.text);
    } catch {
      setTutorError("Network error reaching AI Tutor.");
    } finally {
      setTutorLoading(false);
    }
  };

  const handleCloseAndSaveProgress = async () => {
    const delta = elapsedRef.current - savedSecondsRef.current;
    if (delta >= 10) {
      try {
        const supabase = createBrowserSupabaseClient();
        await supabase.from("study_sessions").insert({
          user_id: userId,
          mode: "custom",
          category_slug: day.categorySlugs[0] ?? null,
          scheduled_date: day.date,
          active_seconds: delta,
          notes: `Calendar study checkpoint: ${day.title}`,
          started_at: startedAt,
          ended_at: new Date().toISOString(),
        });
        savedSecondsRef.current = elapsedRef.current;
      } catch {
        // Ignore
      }
    }
    onClose();
  };

  const handleFinishAndUnderstand = async () => {
    setSavingComplete(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const delta = elapsedRef.current - savedSecondsRef.current;
      if (delta >= 10) {
        await supabase.from("study_sessions").insert({
          user_id: userId,
          mode: "custom",
          category_slug: day.categorySlugs[0] ?? null,
          scheduled_date: day.date,
          active_seconds: delta,
          notes: `Calendar study completed: ${day.title}`,
          started_at: startedAt,
          ended_at: new Date().toISOString(),
        });
        savedSecondsRef.current = elapsedRef.current;
      }
      if (takeaway.trim()) {
        await supabase.from("saved_learnings").insert({
          user_id: userId,
          title: `Day ${day.dayNumber}: ${day.title}`,
          category_slug: day.categorySlugs[0] ?? "numerical",
          content: takeaway.trim(),
          tags: ["calendar-study", `day-${day.dayNumber}`],
          importance: "medium",
        });
      }
      await onCompleteDay(day.date);
      onClose();
    } finally {
      setSavingComplete(false);
    }
  };

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const secs = String(elapsedSeconds % 60).padStart(2, "0");

  return (
    <div className="surface-card border-2 border-[var(--brand-primary)] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-3">
          {day.categorySlugs[0] ? (
            <DomainVectorBadge slug={day.categorySlugs[0]} className="h-11 w-11 shrink-0" />
          ) : (
            <CoachMascotVector className="h-11 w-11 shrink-0" />
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
              Guided Study Session • Day {day.dayNumber} ({formatReadableDate(day.date)})
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">{day.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTimerRunning(!timerRunning)}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-semibold"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <span>{mins}:{secs}</span>
            {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={() => void handleCloseAndSaveProgress()}
            className="btn-secondary p-1.5"
            aria-label="Save progress and close workspace"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Generative Audio Overview */}
      <AudioOverviewPlayer
        topicTitle={`Day ${day.dayNumber}: ${day.title}`}
        categorySlug={day.categorySlugs[0]}
        lessonContext={lessonSummaryText}
        fallbackScript={`Welcome to Day ${day.dayNumber} of your CvSU Entrance Exam plan: ${day.title}. Today's focus is: ${day.objectives.join(" ")} Your recommended drill is: ${day.actionableDrill}.`}
      />

      {/* Mode Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("lesson")}
          className={
            activeTab === "lesson"
              ? "btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
              : "btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
          }
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>1. Concept &amp; Worked Examples</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tutor")}
          className={
            activeTab === "tutor"
              ? "btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
              : "btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
          }
        >
          <Bot className="h-3.5 w-3.5" />
          <span>2. Ask AI Until I Understand</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("drill")}
          className={
            activeTab === "drill"
              ? "btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
              : "btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs shrink-0"
          }
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>3. Check Understanding (5 Items)</span>
        </button>
        {day.isMockExamDay && (
          <Link href="/mock-exam" className="btn-secondary px-3 py-1.5 text-xs font-semibold shrink-0">
            Open Timed Mock Simulator →
          </Link>
        )}
      </div>

      {/* Tab 1: Concept & Examples */}
      {activeTab === "lesson" && (
        <div className="space-y-4">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3.5 text-sm space-y-1">
            <p className="font-semibold text-[var(--brand-primary)]">Today&apos;s Drill Goal</p>
            <p className="text-[var(--text-secondary)]">{day.actionableDrill}</p>
          </div>

          {relevantCategories.length > 0 ? (
            relevantCategories.map((cat) => (
              <div key={cat.slug} className="space-y-3 rounded-md border border-[var(--border-subtle)] p-4">
                <div>
                  <h3 className="text-base font-bold text-[var(--brand-primary)]">{cat.title}</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    <strong>Strategy ({cat.strategyName}):</strong> {cat.strategySummary}
                  </p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {cat.subtopics.map((sub) => (
                    <div key={sub.id} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs space-y-1.5">
                      <p className="font-semibold text-[var(--text-primary)]">{sub.title}</p>
                      <ul className="list-disc pl-4 text-[var(--text-secondary)] space-y-0.5">
                        {sub.keyRules.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <div className="rounded bg-[var(--bg-tint)] p-2 mt-1">
                        <p className="font-semibold">Example: {sub.workedExample.prompt}</p>
                        <p className="text-[var(--text-secondary)]">
                          {sub.workedExample.steps.join(" → ")} <strong>Ans: {sub.workedExample.answer}</strong>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-md border border-[var(--border-subtle)] p-4 space-y-2">
              <h3 className="text-sm font-semibold">Final Logistics &amp; Exam-Day Kit</h3>
              <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                {EXAM_DAY_CHECKLIST.map((c) => (
                  <li key={c.id}>{c.label}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Auto-Saved Markdown AI Tutor */}
      {activeTab === "tutor" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              "Teach me today's topic simply from the beginning.",
              "Show me 2 easy step-by-step examples.",
              "What mistakes or traps do students make here?",
              "Give me a quick check question to test if I understand.",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={tutorLoading}
                onClick={() => void askTutor(preset)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            {messages.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Ask anything about <strong>{day.title}</strong> until every concept feels clear. Your chat saves automatically!
              </p>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg p-3 text-xs ${
                    m.role === "user"
                      ? "bg-[var(--bg-tint)] ml-8 font-medium"
                      : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] mr-2"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <>
                      <MarkdownMessage content={m.text} />
                      <div className="mt-2 flex justify-end border-t border-[var(--border-subtle)] pt-1.5">
                        <SpeakButton text={m.text} label="Listen" />
                      </div>
                    </>
                  ) : (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  )}
                </div>
              ))
            )}
          </div>

          {tutorError && <p className="text-xs text-[var(--danger)]">{tutorError}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askTutor();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Ask a follow-up question until you understand..."
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              className="input-field text-xs"
            />
            <button
              type="submit"
              disabled={tutorLoading || !tutorInput.trim()}
              className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{tutorLoading ? "..." : "Ask"}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Check Understanding Drill */}
      {activeTab === "drill" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--text-secondary)]">
              Test your understanding right here with 5 instant-feedback items.
            </p>
            <button
              type="button"
              onClick={() => {
                setDrillQuestions(generateQuestionsForCategory(primaryCategory, 5));
                setDrillAnswers({});
              }}
              className="btn-secondary px-2.5 py-1 text-xs"
            >
              New 5 Questions
            </button>
          </div>

          {drillQuestions.map((q, idx) => {
            const sel = drillAnswers[q.id];
            return (
              <div key={q.id} className="rounded border border-[var(--border-subtle)] p-3.5 text-xs space-y-2">
                <p className="font-semibold">
                  {idx + 1}. {q.pairLeft && q.pairRight ? `${q.pairLeft} vs ${q.pairRight}` : q.prompt}
                </p>
                {q.svgMarkup && (
                  <div
                    className="rounded border border-[var(--border-subtle)] bg-white p-2 inline-block"
                    dangerouslySetInnerHTML={{ __html: q.svgMarkup }}
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDrillAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`rounded border px-3 py-1.5 text-xs ${
                        sel === opt
                          ? opt === q.correctOption
                            ? "border-[var(--success)] bg-[var(--success-bg)] font-semibold"
                            : "border-[var(--danger)] bg-[var(--danger-bg)] font-semibold"
                          : "border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {sel && (
                  <p className="text-[var(--text-secondary)]">
                    <strong>{sel === q.correctOption ? "Correct!" : `Correct: ${q.correctOption}.`}</strong>{" "}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Completion Footer */}
      <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="text"
          placeholder="Optional takeaway to save (e.g., 'Always pad decimal places first')..."
          value={takeaway}
          onChange={(e) => setTakeaway(e.target.value)}
          className="input-field text-xs flex-1"
        />
        <button
          type="button"
          disabled={savingComplete}
          onClick={handleFinishAndUnderstand}
          className="btn-primary flex items-center justify-center gap-1.5 px-4 py-2 text-xs shrink-0"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{savingComplete ? "Saving..." : "I Understand — Complete Day & Save Time"}</span>
        </button>
      </div>
    </div>
  );
}
