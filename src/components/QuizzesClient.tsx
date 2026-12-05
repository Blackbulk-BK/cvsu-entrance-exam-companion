"use client";

import React, { useEffect, useState } from "react";
import { CURRICULUM_CATEGORIES, type CategorySlug } from "@/lib/curriculum/data";
import { generateQuestionsForCategory } from "@/lib/assessment/generators";
import type { AssessmentQuestion } from "@/lib/assessment/types";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useSound } from "@/components/SoundProvider";
import { AlertCircle, CheckCircle2, Clock, RotateCcw } from "lucide-react";

export interface MistakeRecord {
  id: string;
  category_slug: string;
  question_prompt: string;
  selected_answer: string | null;
  correct_answer: string;
  explanation: string;
  resolved: boolean;
}

export function QuizzesClient({
  userId,
  initialCategory,
  initialMistakes,
}: {
  userId: string;
  initialCategory?: string;
  initialMistakes: MistakeRecord[];
}) {
  const { play } = useSound();
  const validCat = CURRICULUM_CATEGORIES.some((c) => c.slug === initialCategory)
    ? (initialCategory as CategorySlug)
    : "numerical";

  const [category, setCategory] = useState<CategorySlug | "mixed">(validCat);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [timedMode, setTimedMode] = useState(true);
  const [feedbackMode, setFeedbackMode] = useState<"immediate" | "end">("end");

  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [submitted, setSubmitted] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>(initialMistakes);

  useEffect(() => {
    if (!startedAtMs || submitted || !timedMode) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void finishQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  });

  const startQuiz = () => {
    const qs = generateQuestionsForCategory(category, questionCount, difficulty);
    setQuestions(qs);
    setAnswers({});
    setCurrentIdx(0);
    setSubmitted(false);
    setSecondsLeft(300);
    setStartedAtMs(Date.now());
  };

  const finishQuiz = async () => {
    if (submitted || questions.length === 0) return;
    setSubmitted(true);
    play("levelup");
    const elapsedSec = startedAtMs ? Math.max(1, Math.round((Date.now() - startedAtMs) / 1000)) : 1;
    setDurationSeconds(elapsedSec);

    let correctCount = 0;
    let unansweredCount = 0;
    const wrongTopics = new Set<string>();
    const newMistakes: Omit<MistakeRecord, "id">[] = [];

    for (const q of questions) {
      const sel = answers[q.id];
      if (!sel) {
        unansweredCount += 1;
        wrongTopics.add(q.topicSlug);
      } else if (sel === q.correctOption) {
        correctCount += 1;
      } else {
        wrongTopics.add(q.topicSlug);
        newMistakes.push({
          category_slug: q.categorySlug,
          question_prompt: q.pairLeft ? `${q.pairLeft} vs ${q.pairRight}` : q.prompt,
          selected_answer: sel,
          correct_answer: q.correctOption,
          explanation: q.explanation,
          resolved: false,
        });
      }
    }

    const incorrectCount = questions.length - correctCount - unansweredCount;
    const scorePercent = Number(((correctCount / questions.length) * 100).toFixed(1));
    const avgMs = Math.round((elapsedSec * 1000) / questions.length);

    const supabase = createBrowserSupabaseClient();
    const { data: attempt } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: userId,
        category_slug: category,
        mode: timedMode ? (category === "clerical" ? "clerical_sprint" : "timed_5min") : "practice",
        total_questions: questions.length,
        correct_count: correctCount,
        incorrect_count: incorrectCount,
        unanswered_count: unansweredCount,
        score_percent: scorePercent,
        duration_seconds: elapsedSec,
        avg_response_ms: avgMs,
        weak_topics: Array.from(wrongTopics),
      })
      .select("id")
      .single();

    if (newMistakes.length > 0) {
      const { data: insertedMistakes } = await supabase
        .from("mistake_entries")
        .insert(
          newMistakes.map((m) => ({
            user_id: userId,
            category_slug: m.category_slug,
            question_prompt: m.question_prompt,
            selected_answer: m.selected_answer,
            correct_answer: m.correct_answer,
            explanation: m.explanation,
            source_attempt_id: attempt?.id ?? null,
          }))
        )
        .select("id, category_slug, question_prompt, selected_answer, correct_answer, explanation, resolved");

      if (insertedMistakes) {
        setMistakes((prev) => [...(insertedMistakes as MistakeRecord[]), ...prev]);
      }
    }
  };

  const resolveMistake = async (id: string) => {
    const supabase = createBrowserSupabaseClient();
    await supabase.from("mistake_entries").update({ resolved: true }).eq("id", id);
    setMistakes((prev) => prev.map((m) => (m.id === id ? { ...m, resolved: true } : m)));
  };

  const activeQ = questions[currentIdx];
  const score = questions.filter((q) => answers[q.id] === q.correctOption).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Categorized Drills &amp; Mistake Notebook
        </p>
        <h1 className="text-2xl font-bold">Quizzes &amp; Practice Engine</h1>
      </div>

      {/* Setup Card */}
      {questions.length === 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="surface-card p-6 lg:col-span-2 space-y-4">
            <h2 className="text-base font-semibold">Configure Practice Session</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as CategorySlug | "mixed";
                    setCategory(next);
                    if (next === "clerical" && questionCount < 40) setQuestionCount(80);
                  }}
                  className="input-field text-sm"
                >
                  {CURRICULUM_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                  <option value="mixed">Mixed All Core Domains</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Question Count
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="input-field text-sm"
                >
                  <option value={5}>5 items (Quick check)</option>
                  <option value={10}>10 items</option>
                  <option value={20}>20 items (Standard)</option>
                  <option value={30}>30 items (Full Math/Abstract)</option>
                  <option value={80}>80 items (Clerical Speed Drill)</option>
                  <option value={100}>100 items (Full Clerical Sprint)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                  className="input-field text-sm"
                >
                  <option value="easy">Foundational (Easy)</option>
                  <option value="medium">Standard CvSU Pace (Medium)</option>
                  <option value="hard">Challenge (Hard)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Feedback &amp; Timer
                </label>
                <div className="flex gap-2">
                  <select
                    value={feedbackMode}
                    onChange={(e) => setFeedbackMode(e.target.value as "immediate" | "end")}
                    className="input-field text-xs"
                  >
                    <option value="end">End Review</option>
                    <option value="immediate">Immediate</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setTimedMode(!timedMode)}
                    className={timedMode ? "btn-primary px-3 text-xs shrink-0" : "btn-secondary px-3 text-xs shrink-0"}
                  >
                    {timedMode ? "5m Timer ON" : "Untimed"}
                  </button>
                </div>
              </div>
            </div>
            <button type="button" onClick={startQuiz} className="btn-primary px-5 py-2.5 text-sm">
              Start Practice Set
            </button>
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Mistake Notebook</h2>
            {mistakes.filter((m) => !m.resolved).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No unresolved mistakes logged. Incorrect quiz responses are collected here automatically.
              </p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto">
                {mistakes
                  .filter((m) => !m.resolved)
                  .slice(0, 10)
                  .map((m) => (
                    <li key={m.id} className="rounded border border-[var(--border-subtle)] p-2.5 text-xs space-y-1">
                      <p className="font-semibold text-[var(--text-primary)]">{m.question_prompt}</p>
                      <p className="text-[var(--danger)]">Your answer: {m.selected_answer ?? "Blank"}</p>
                      <p className="text-[var(--success)]">Correct: {m.correct_answer}</p>
                      <p className="text-[var(--text-secondary)]">{m.explanation}</p>
                      <button
                        type="button"
                        onClick={() => resolveMistake(m.id)}
                        className="text-[11px] font-semibold text-[var(--brand-primary)] hover:underline"
                      >
                        Mark Reviewed
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Active Quiz Runner */}
      {questions.length > 0 && !submitted && activeQ && (
        <div className="surface-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Item {currentIdx + 1} of {questions.length} • {activeQ.categorySlug.toUpperCase()}
            </span>
            {timedMode && (
              <span
                className={`flex items-center gap-1 font-mono text-sm font-bold ${
                  secondsLeft <= 60 ? "text-[var(--accent-gold)]" : "text-[var(--brand-primary)]"
                }`}
              >
                <Clock className="h-4 w-4" />
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                {String(secondsLeft % 60).padStart(2, "0")}
              </span>
            )}
          </div>

          {timedMode && secondsLeft <= 60 && (
            <div className="rounded border border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] px-3 py-2 text-xs font-medium text-[var(--accent-gold)]">
              1-Minute Sweep Warning: Check unanswered rows and submit before time runs out!
            </div>
          )}

          <div className="space-y-4">
            <p className="text-base font-semibold">{activeQ.prompt}</p>

            {activeQ.pairLeft && activeQ.pairRight && (
              <div className="grid gap-3 sm:grid-cols-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-muted)] p-4 font-mono text-lg font-bold tracking-wider text-center">
                <span>{activeQ.pairLeft}</span>
                <span>{activeQ.pairRight}</span>
              </div>
            )}

            {activeQ.svgMarkup && (
              <div
                className="rounded-md border border-[var(--border-subtle)] bg-white p-4 inline-block"
                dangerouslySetInnerHTML={{ __html: activeQ.svgMarkup }}
              />
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {activeQ.options.map((opt) => {
                const selected = answers[activeQ.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [activeQ.id]: opt }));
                      if (feedbackMode === "immediate") {
                        play(opt === activeQ.correctOption ? "correct" : "wrong");
                      } else {
                        play("click");
                      }
                    }}
                    className={`rounded-md border p-3 text-left text-sm transition-colors ${
                      selected
                        ? "border-[var(--brand-primary)] bg-[var(--bg-tint)] font-semibold"
                        : "border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {feedbackMode === "immediate" && answers[activeQ.id] && (
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs space-y-1">
                <p className="font-semibold">
                  {answers[activeQ.id] === activeQ.correctOption ? "Correct!" : `Correct answer: ${activeQ.correctOption}`}
                </p>
                <p className="text-[var(--text-secondary)]">{activeQ.explanation}</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentIdx >= questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
              </button>
            </div>
            <button type="button" onClick={finishQuiz} className="btn-primary px-4 py-1.5 text-xs">
              Finish &amp; Score Quiz
            </button>
          </div>
        </div>
      )}

      {/* Results View */}
      {questions.length > 0 && submitted && (
        <div className="surface-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                Score: {score} / {questions.length} ({((score / questions.length) * 100).toFixed(1)}%)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Time spent: {durationSeconds}s • Average:{" "}
                {Math.round((durationSeconds * 1000) / questions.length)} ms/item
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuestions([])}
              className="btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New Practice Set</span>
            </button>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const sel = answers[q.id];
              const ok = sel === q.correctOption;
              return (
                <div key={q.id} className="rounded border border-[var(--border-subtle)] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      #{idx + 1}: {q.pairLeft ? `${q.pairLeft} vs ${q.pairRight}` : q.prompt}
                    </span>
                    {ok ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-[var(--danger)]" />
                    )}
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Your answer: <strong>{sel ?? "Unanswered"}</strong> • Correct:{" "}
                    <strong className="text-[var(--brand-primary)]">{q.correctOption}</strong>
                  </p>
                  <p className="text-[var(--text-muted)]">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
