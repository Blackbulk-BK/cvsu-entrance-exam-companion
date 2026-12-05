"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  EXAM_DAY_CHECKLIST,
  EXAM_DAY_TACTICS,
  STUDY_PHASES,
  STUDY_PLAN_DAYS,
} from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { CheckSquare, Play, Square } from "lucide-react";
import { CATEGORY_THEMES } from "@/lib/gamification";

export function StudyPlanClient({
  userId,
  completedDates,
  initialChecklist,
}: {
  userId: string;
  completedDates: string[];
  initialChecklist: Record<string, boolean>;
}) {
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initialChecklist);
  const completedSet = new Set(completedDates);

  const toggleItem = async (id: string) => {
    const next = { ...checklist, [id]: !checklist[id] };
    setChecklist(next);
    const supabase = createBrowserSupabaseClient();
    await supabase.from("study_day_statuses").upsert(
      {
        user_id: userId,
        scheduled_date: "2027-01-04",
        checklist_state: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,scheduled_date" }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Curriculum Roadmap &amp; Readiness Checklist
        </p>
        <h1 className="text-2xl font-bold">My 31-Day Study Plan</h1>
      </div>

      <section className="space-y-4">
        {STUDY_PHASES.map((phase) => {
          const days = STUDY_PLAN_DAYS.filter((d) => d.phaseId === phase.id);
          const doneCount = days.filter((d) => completedSet.has(d.date)).length;
          return (
            <div key={phase.id} className="surface-card p-5 space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[var(--brand-primary)]">{phase.title}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{phase.dateRangeLabel}</p>
                </div>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {doneCount} / {days.length} completed
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">{phase.goal}</p>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {days.map((d) => {
                  const done = completedSet.has(d.date);
                  const slug = d.categorySlugs[0];
                  const theme = slug ? CATEGORY_THEMES[slug] : null;
                  return (
                    <Link
                      key={d.date}
                      href={`/calendar?date=${d.date}&autostart=1`}
                      className={`flex flex-col justify-between rounded-xl border-2 p-3 text-xs transition-all hover:scale-[1.01] ${
                        done
                          ? "border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30"
                          : theme
                            ? `${theme.borderClass} ${theme.bgSoftClass}`
                            : "border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      <div>
                        <div className="flex justify-between font-bold">
                          <span>Day {d.dayNumber} ({d.date.slice(5)})</span>
                          <span>{done ? "Done ✓" : `${d.recommendedMinutes}m`}</span>
                        </div>
                        <p className="mt-1 font-semibold text-[var(--text-primary)]">{d.title}</p>
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--brand-primary)]">
                        <Play className="h-3 w-3" />
                        <span>{done ? "Review Again" : "Start Studying"}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Exam-Day Readiness Checklist</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Persists to your account so you can verify everything before Jan 5, 2027.
          </p>
          <ul className="space-y-2">
            {EXAM_DAY_CHECKLIST.map((item) => {
              const checked = Boolean(checklist[item.id]);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full items-center gap-2.5 rounded border border-[var(--border-subtle)] p-2.5 text-left text-sm hover:bg-[var(--bg-muted)]"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <span className={checked ? "line-through text-[var(--text-muted)]" : ""}>
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Exam-Day Execution Tactics</h2>
          <div className="space-y-3">
            {EXAM_DAY_TACTICS.map((t) => (
              <div key={t.title} className="rounded border border-[var(--border-subtle)] p-3">
                <p className="text-sm font-semibold text-[var(--brand-primary)]">{t.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{t.details}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
