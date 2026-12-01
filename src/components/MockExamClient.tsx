"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { generateQuestionsForCategory } from "@/lib/assessment/generators";
import type { AssessmentQuestion } from "@/lib/assessment/types";
import type { CategorySlug } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AlertTriangle, Lock, Play, RotateCcw } from "lucide-react";

interface MockSectionSpec {
  order: number;
  categorySlug: CategorySlug;
  title: string;
  itemCount: number;
  timeLimitSeconds: number;
}

const SIX_SECTION_CONFIG: MockSectionSpec[] = [
  { order: 1, categorySlug: "numerical", title: "Section 1: Numerical Ability", itemCount: 20, timeLimitSeconds: 300 },
  { order: 2, categorySlug: "verbal", title: "Section 2: Verbal Reasoning", itemCount: 30, timeLimitSeconds: 300 },
  { order: 3, categorySlug: "abstract", title: "Section 3: Abstract Reasoning", itemCount: 20, timeLimitSeconds: 300 },
  { order: 4, categorySlug: "mechanical", title: "Section 4: Spatial & Mechanical", itemCount: 20, timeLimitSeconds: 300 },
  { order: 5, categorySlug: "clerical", title: "Section 5: Perceptual Speed & Clerical (S/D)", itemCount: 80, timeLimitSeconds: 300 },
  { order: 6, categorySlug: "science", title: "Section 6: General Science & Info (Safety Net)", itemCount: 20, timeLimitSeconds: 300 },
];

interface ActiveExamState {
  attemptId: string | null;
  configType: "5_section" | "6_section";
  sections: Array<MockSectionSpec & { questions: AssessmentQuestion[]; locked: boolean; durationSeconds: number }>;
  currentSectionIdx: number;
  sectionStartedAtMs: number;
  answers: Record<string, Record<number, string>>;
}

const STORAGE_KEY = "cvsu_active_mock_exam_v1";

export function MockExamClient({
  userId,
  pastExams,
}: {
  userId: string;
  pastExams: Array<{
    id: string;
    config_type: string;
    total_questions: number;
    total_correct: number;
    overall_percent: number;
    completed_at: string | null;
  }>;
}) {
  const [configType, setConfigType] = useState<"6_section" | "5_section">("6_section");
  const [exam, setExam] = useState<ActiveExamState | null>(null);
  const [currentItemIdx, setCurrentItemIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [finishedReport, setFinishedReport] = useState<ActiveExamState | null>(null);
  const advancingRef = useRef(false);

  const lockAndAdvanceSection = useCallback(async () => {
    if (!exam) return;
    const idx = exam.currentSectionIdx;
    const currentSec = exam.sections[idx];
    const elapsed = Math.min(
      currentSec.timeLimitSeconds,
      Math.max(1, Math.round((Date.now() - exam.sectionStartedAtMs) / 1000))
    );

    const updatedSections = exam.sections.map((s, sIdx) =>
      sIdx === idx ? { ...s, locked: true, durationSeconds: elapsed } : s
    );

    const secCorrect = currentSec.questions.filter(
      (q) => exam.answers[q.id]?.[idx] === q.correctOption
    ).length;

    if (exam.attemptId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("exam_sections").upsert(
        {
          exam_attempt_id: exam.attemptId,
          user_id: userId,
          section_order: currentSec.order,
          category_slug: currentSec.categorySlug,
          title: currentSec.title,
          time_limit_seconds: currentSec.timeLimitSeconds,
          locked_at: new Date().toISOString(),
          duration_seconds: elapsed,
          total_questions: currentSec.questions.length,
          correct_count: secCorrect,
        },
        { onConflict: "exam_attempt_id,section_order" }
      );
    }

    if (idx + 1 >= updatedSections.length) {
      const totalQ = updatedSections.reduce((a, s) => a + s.questions.length, 0);
      const totalC = updatedSections.reduce(
        (a, s, sIdx) =>
          a + s.questions.filter((q) => exam.answers[q.id]?.[sIdx] === q.correctOption).length,
        0
      );
      const pct = Number(((totalC / Math.max(1, totalQ)) * 100).toFixed(1));

      if (exam.attemptId) {
        const supabase = createBrowserSupabaseClient();
        await supabase
          .from("exam_attempts")
          .update({
            status: "completed",
            total_questions: totalQ,
            total_correct: totalC,
            overall_percent: pct,
            completed_at: new Date().toISOString(),
          })
          .eq("id", exam.attemptId);
      }

      const finalState: ActiveExamState = {
        ...exam,
        sections: updatedSections,
      };
      window.localStorage.removeItem(STORAGE_KEY);
      setExam(null);
      setFinishedReport(finalState);
      advancingRef.current = false;
      return;
    }

    setCurrentItemIdx(0);
    setExam({
      ...exam,
      sections: updatedSections,
      currentSectionIdx: idx + 1,
      sectionStartedAtMs: Date.now(),
    });
    advancingRef.current = false;
  }, [exam, userId]);

  // Restore saved active mock session on reload without resetting section clock
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ActiveExamState;
          if (parsed && parsed.sections?.length > 0) {
            setExam(parsed);
          }
        }
      } catch {
        // Ignore invalid localStorage
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!exam) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(exam));
  }, [exam]);

  useEffect(() => {
    if (!exam) return;
    const tick = () => {
      const sec = exam.sections[exam.currentSectionIdx];
      if (!sec) return;
      const elapsed = Math.floor((Date.now() - exam.sectionStartedAtMs) / 1000);
      const rem = Math.max(0, sec.timeLimitSeconds - elapsed);
      setSecondsLeft(rem);
      if (rem === 0 && !advancingRef.current) {
        advancingRef.current = true;
        void lockAndAdvanceSection();
      }
    };
    const initId = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [exam, lockAndAdvanceSection]);

  const startMockExam = async () => {
    const specs = configType === "6_section" ? SIX_SECTION_CONFIG : SIX_SECTION_CONFIG.slice(0, 5);
    const sections = specs.map((spec) => {
      const qs =
        spec.categorySlug === "mechanical"
          ? [
              ...generateQuestionsForCategory("spatial", 10),
              ...generateQuestionsForCategory("mechanical", 10),
            ]
          : generateQuestionsForCategory(spec.categorySlug, spec.itemCount);
      return {
        ...spec,
        questions: qs,
        locked: false,
        durationSeconds: 0,
      };
    });

    let attemptId: string | null = null;
    try {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase
        .from("exam_attempts")
        .insert({
          user_id: userId,
          config_type: configType,
          status: "in_progress",
          total_questions: sections.reduce((a, s) => a + s.questions.length, 0),
        })
        .select("id")
        .single();
      attemptId = data?.id ?? null;
    } catch {
      attemptId = null;
    }

    const nextState: ActiveExamState = {
      attemptId,
      configType,
      sections,
      currentSectionIdx: 0,
      sectionStartedAtMs: Date.now(),
      answers: {},
    };
    advancingRef.current = false;
    setFinishedReport(null);
    setCurrentItemIdx(0);
    setExam(nextState);
  };

  const selectAnswer = (questionId: string, option: string) => {
    if (!exam) return;
    const secIdx = exam.currentSectionIdx;
    if (exam.sections[secIdx].locked) return;
    setExam((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: { ...(prev.answers[questionId] ?? {}), [secIdx]: option },
        },
      };
    });
  };

  if (finishedReport) {
    const totalQ = finishedReport.sections.reduce((a, s) => a + s.questions.length, 0);
    const totalC = finishedReport.sections.reduce(
      (a, s, sIdx) =>
        a + s.questions.filter((q) => finishedReport.answers[q.id]?.[sIdx] === q.correctOption).length,
      0
    );
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
              Simulation Complete
            </p>
            <h1 className="text-2xl font-bold">
              Final Raw Score: {totalC} / {totalQ} ({((totalC / totalQ) * 100).toFixed(1)}%)
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setFinishedReport(null)}
            className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Back to Simulator Lobby</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {finishedReport.sections.map((s, sIdx) => {
            const c = s.questions.filter((q) => finishedReport.answers[q.id]?.[sIdx] === q.correctOption).length;
            return (
              <div key={s.order} className="surface-card p-4 space-y-1">
                <p className="text-xs font-semibold text-[var(--brand-primary)]">{s.title}</p>
                <p className="text-lg font-bold">
                  {c} / {s.questions.length} ({((c / s.questions.length) * 100).toFixed(1)}%)
                </p>
                <p className="text-xs text-[var(--text-muted)]">Time used: {s.durationSeconds}s / 300s</p>
              </div>
            );
          })}
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Incorrect &amp; Unanswered Review</h2>
          {finishedReport.sections.map((s, sIdx) =>
            s.questions
              .filter((q) => finishedReport.answers[q.id]?.[sIdx] !== q.correctOption)
              .slice(0, 12)
              .map((q) => (
                <div key={q.id} className="rounded border border-[var(--border-subtle)] p-3 text-xs space-y-1">
                  <p className="font-semibold">
                    [{s.title}] {q.pairLeft ? `${q.pairLeft} vs ${q.pairRight}` : q.prompt}
                  </p>
                  <p className="text-[var(--danger)]">
                    Selected: {finishedReport.answers[q.id]?.[sIdx] ?? "Unanswered"}
                  </p>
                  <p className="text-[var(--success)]">Correct: {q.correctOption}</p>
                  <p className="text-[var(--text-secondary)]">{q.explanation}</p>
                </div>
              ))
          )}
        </div>
      </div>
    );
  }

  if (exam) {
    const sec = exam.sections[exam.currentSectionIdx];
    const q = sec.questions[currentItemIdx];
    const oneMinuteWarning = secondsLeft <= 60;

    return (
      <div className="space-y-5">
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Strict No-Backtracking Mode • Section {sec.order} of {exam.sections.length}
            </p>
            <h1 className="text-lg font-bold text-[var(--brand-primary)]">{sec.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {exam.sections.map((s, idx) => (
                <span
                  key={s.order}
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                    idx < exam.currentSectionIdx
                      ? "bg-[var(--bg-muted)] text-[var(--text-muted)]"
                      : idx === exam.currentSectionIdx
                        ? "bg-[var(--brand-primary)] text-white"
                        : "border border-[var(--border-subtle)] text-[var(--text-muted)]"
                  }`}
                >
                  {idx < exam.currentSectionIdx && <Lock className="h-3 w-3" />}
                  S{s.order}
                </span>
              ))}
            </div>
            <span
              className={`rounded px-3 py-1 font-mono text-lg font-bold ${
                oneMinuteWarning
                  ? "bg-[var(--accent-gold-bg)] text-[var(--accent-gold)] border border-[var(--accent-gold)]"
                  : "bg-[var(--bg-tint)] text-[var(--brand-primary)]"
              }`}
            >
              {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </span>
          </div>
        </div>

        {oneMinuteWarning && (
          <div className="rounded-md border border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] p-3 flex items-center gap-2 text-xs font-semibold text-[var(--accent-gold)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              1-Minute Sweep Warning! Stop long computations and fill every remaining item before the section auto-locks.
            </span>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-4">
          <div className="surface-card p-6 lg:col-span-3 space-y-5">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Question #{currentItemIdx + 1} of {sec.questions.length}
            </p>
            <p className="text-base font-semibold">{q.prompt}</p>

            {q.pairLeft && q.pairRight && (
              <div className="grid gap-3 sm:grid-cols-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-muted)] p-4 font-mono text-lg font-bold tracking-wider text-center">
                <span>{q.pairLeft}</span>
                <span>{q.pairRight}</span>
              </div>
            )}

            {q.svgMarkup && (
              <div
                className="rounded border border-[var(--border-subtle)] bg-white p-4 inline-block"
                dangerouslySetInnerHTML={{ __html: q.svgMarkup }}
              />
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt) => {
                const selected = exam.answers[q.id]?.[exam.currentSectionIdx] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => selectAnswer(q.id, opt)}
                    className={`rounded-md border p-3 text-left text-sm ${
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

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentItemIdx === 0}
                  onClick={() => setCurrentItemIdx((i) => Math.max(0, i - 1))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Prev Item
                </button>
                <button
                  type="button"
                  disabled={currentItemIdx >= sec.questions.length - 1}
                  onClick={() => setCurrentItemIdx((i) => Math.min(sec.questions.length - 1, i + 1))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next Item
                </button>
              </div>
              <button
                type="button"
                onClick={() => void lockAndAdvanceSection()}
                className="btn-primary px-4 py-1.5 text-xs"
              >
                {exam.currentSectionIdx + 1 >= exam.sections.length
                  ? "Lock & Finish Exam"
                  : "Lock Section & Advance →"}
              </button>
            </div>
          </div>

          {/* Scantron / Answer-Sheet Preview */}
          <div className="surface-card p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Answer Sheet ({sec.questions.filter((item) => exam.answers[item.id]?.[exam.currentSectionIdx]).length}/{sec.questions.length})
            </p>
            <div className="grid grid-cols-5 gap-1.5 max-h-80 overflow-y-auto">
              {sec.questions.map((item, idx) => {
                const answered = Boolean(exam.answers[item.id]?.[exam.currentSectionIdx]);
                const active = idx === currentItemIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentItemIdx(idx)}
                    className={`rounded py-1 text-[11px] font-mono font-semibold border ${
                      active
                        ? "border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]"
                        : "border-[var(--border-subtle)]"
                    } ${answered ? "bg-[var(--brand-primary)] text-white" : "bg-[var(--bg-muted)]"}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          5-Minute Subtest Speed Battery
        </p>
        <h1 className="text-2xl font-bold">CvSU-Style Mock Examination Simulator</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-6 lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold">Select Booklet Configuration</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Every section enforces a strict <strong>5-minute countdown</strong> with a <strong>1-minute sweep warning</strong> at 4:00 elapsed. Once a section locks or expires, returning to earlier sections is disabled.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setConfigType("6_section")}
              className={`rounded-md border p-4 text-left ${
                configType === "6_section"
                  ? "border-[var(--brand-primary)] bg-[var(--bg-tint)]"
                  : "border-[var(--border-subtle)]"
              }`}
            >
              <p className="font-semibold text-sm">6-Section Full Battery (30 mins)</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Numerical, Verbal, Abstract, Spatial &amp; Mechanical, 80-item Clerical S/D, and General Science Safety Net.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setConfigType("5_section")}
              className={`rounded-md border p-4 text-left ${
                configType === "5_section"
                  ? "border-[var(--brand-primary)] bg-[var(--bg-tint)]"
                  : "border-[var(--border-subtle)]"
              }`}
            >
              <p className="font-semibold text-sm">5-Section Core Battery (25 mins)</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Matches Indang reports omitting General Science: Numerical, Verbal, Abstract, Spatial &amp; Mechanical, Clerical S/D.
              </p>
            </button>
          </div>

          <button type="button" onClick={startMockExam} className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm">
            <Play className="h-4 w-4" />
            <span>Start Timed Mock Simulation</span>
          </button>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Mock Exam History</h2>
          {pastExams.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No completed simulations yet.</p>
          ) : (
            <ul className="space-y-2">
              {pastExams.map((e) => (
                <li key={e.id} className="rounded border border-[var(--border-subtle)] p-2.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{e.config_type.replace("_", " ")}</span>
                    <span className="text-[var(--brand-primary)]">{e.overall_percent}%</span>
                  </div>
                  <p className="text-[var(--text-muted)]">
                    {e.total_correct} / {e.total_questions} correct
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
