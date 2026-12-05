"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  STUDY_PHASES,
  STUDY_PLAN_DAYS,
  CURRICULUM_CATEGORIES,
  type StudyPlanDay,
} from "@/lib/curriculum/data";
import { CATEGORY_THEMES } from "@/lib/gamification";
import { formatReadableDate } from "@/lib/manila-time";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useSound } from "@/components/SoundProvider";
import { DayStudyWorkspace } from "@/components/DayStudyWorkspace";
import { Calendar, CheckCircle2, Clock, AlertTriangle, RotateCcw, Play, Sparkles } from "lucide-react";

export interface DayStatusRecord {
  scheduled_date: string;
  status: "pending" | "in_progress" | "completed" | "rescheduled";
  rescheduled_to: string | null;
}

export interface RecoveryTaskRecord {
  id: string;
  title: string;
  target_date: string;
  original_missed_date: string | null;
  status: "pending" | "in_progress" | "completed";
}

export function StudyCalendarClient({
  userId,
  todayKey,
  initialSelectedDate,
  autoStartStudy = false,
  initialStatuses,
  initialRecoveryTasks,
  cycleStart,
  cycleEnd,
}: {
  userId: string;
  todayKey: string;
  initialSelectedDate?: string;
  autoStartStudy?: boolean;
  initialStatuses: DayStatusRecord[];
  initialRecoveryTasks: RecoveryTaskRecord[];
  cycleStart: string;
  cycleEnd: string;
}) {
  const { play } = useSound();
  const [statuses, setStatuses] = useState<DayStatusRecord[]>(initialStatuses);
  const [recoveryTasks, setRecoveryTasks] = useState<RecoveryTaskRecord[]>(initialRecoveryTasks);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");

  const resolvedInitialDate =
    initialSelectedDate && STUDY_PLAN_DAYS.some((d) => d.date === initialSelectedDate)
      ? initialSelectedDate
      : STUDY_PLAN_DAYS.some((d) => d.date === todayKey)
        ? todayKey
        : STUDY_PLAN_DAYS[0].date;

  const [selectedDate, setSelectedDate] = useState<string>(resolvedInitialDate);
  const [rescheduleTarget, setRescheduleTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [studyingDate, setStudyingDate] = useState<string | null>(
    autoStartStudy ? resolvedInitialDate : null
  );

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const dayCardRef = useRef<HTMLDivElement | null>(null);

  const statusMap = useMemo(() => {
    const m = new Map<string, DayStatusRecord>();
    statuses.forEach((s) => m.set(s.scheduled_date, s));
    return m;
  }, [statuses]);

  const selectedDay: StudyPlanDay =
    STUDY_PLAN_DAYS.find((d) => d.date === selectedDate) ?? STUDY_PLAN_DAYS[0];
  const selectedStatus = statusMap.get(selectedDay.date)?.status ?? "pending";

  const missedDays = useMemo(() => {
    return STUDY_PLAN_DAYS.filter((d) => {
      const st = statusMap.get(d.date)?.status ?? "pending";
      return d.date < todayKey && st !== "completed" && st !== "rescheduled";
    });
  }, [statusMap, todayKey]);

  const visibleDays = useMemo(() => {
    if (viewMode === "month") return STUDY_PLAN_DAYS;
    const idx = STUDY_PLAN_DAYS.findIndex((d) => d.date === selectedDate);
    const startIdx = Math.max(0, Math.floor(idx / 7) * 7);
    return STUDY_PLAN_DAYS.slice(startIdx, startIdx + 7);
  }, [viewMode, selectedDate]);

  const updateDayStatus = async (
    dateKey: string,
    nextStatus: DayStatusRecord["status"],
    rescheduledTo: string | null = null
  ) => {
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const payload = {
        user_id: userId,
        scheduled_date: dateKey,
        status: nextStatus,
        rescheduled_to: rescheduledTo,
        completed_at: nextStatus === "completed" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("study_day_statuses")
        .upsert(payload, { onConflict: "user_id,scheduled_date" });
      if (!error) {
        setStatuses((prev) => {
          const rest = prev.filter((p) => p.scheduled_date !== dateKey);
          return [...rest, { scheduled_date: dateKey, status: nextStatus, rescheduled_to: rescheduledTo }];
        });
        if (nextStatus === "completed") play("levelup");
      }
    } catch {
      // Allow offline/local progress without crashing UI
    } finally {
      setSaving(false);
    }
  };

  const handleStartStudying = (day: StudyPlanDay) => {
    play("click");
    setStudyingDate(day.date);
    if ((statusMap.get(day.date)?.status ?? "pending") === "pending") {
      void updateDayStatus(day.date, "in_progress");
    }
    window.setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSelectTile = (dateKey: string) => {
    play("click");
    setSelectedDate(dateKey);
    if (window.innerWidth < 1024) {
      window.setTimeout(() => {
        dayCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const createRecoveryTask = async (day: StudyPlanDay) => {
    const targetDate = rescheduleTarget || todayKey;
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("study_tasks")
        .insert({
          user_id: userId,
          title: `Recovery: ${day.title}`,
          category_slug: day.categorySlugs[0] ?? null,
          target_date: targetDate,
          is_recovery_task: true,
          original_missed_date: day.date,
          status: "pending",
        })
        .select("id, title, target_date, original_missed_date, status")
        .single();

      if (!error && data) {
        setRecoveryTasks((prev) => [data as RecoveryTaskRecord, ...prev]);
        await updateDayStatus(day.date, "rescheduled", targetDate);
        play("click");
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleRecoveryComplete = async (task: RecoveryTaskRecord) => {
    const next = task.status === "completed" ? "pending" : "completed";
    const supabase = createBrowserSupabaseClient();
    await supabase
      .from("study_tasks")
      .update({
        status: next,
        completed_at: next === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", task.id);
    setRecoveryTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: next } : t))
    );
    if (next === "completed") play("correct");
  };

  const requestNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifStatus("Browser notifications are not supported on this device.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(
      perm === "granted"
        ? "Study reminders enabled for this browser."
        : "Notification permission was declined."
    );
  };

  const primarySlug = selectedDay.categorySlugs[0];
  const dayTheme = primarySlug ? CATEGORY_THEMES[primarySlug] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
            Cycle: {cycleStart} to {cycleEnd} (Asia/Manila)
          </p>
          <h1 className="text-2xl font-extrabold">31-Day Study Calendar</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              play("click");
              setViewMode("month");
            }}
            className={viewMode === "month" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            31-Day View
          </button>
          <button
            type="button"
            onClick={() => {
              play("click");
              setViewMode("week");
            }}
            className={viewMode === "week" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            Weekly View
          </button>
          <button
            type="button"
            onClick={requestNotifications}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            Reminders
          </button>
        </div>
      </div>

      {notifStatus && (
        <p className="text-xs text-[var(--text-secondary)]">{notifStatus}</p>
      )}

      {missedDays.length > 0 && (
        <div className="surface-card border-amber-400 bg-[var(--accent-gold-bg)] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent-gold)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{missedDays.length} missed scheduled day(s) — original schedule preserved</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Tap any date below and press <strong>Start Studying</strong> or create a recovery task.
          </p>
        </div>
      )}

      <div ref={workspaceRef}>
        {studyingDate === selectedDay.date && (
          <DayStudyWorkspace
            key={selectedDay.date}
            userId={userId}
            day={selectedDay}
            onClose={() => setStudyingDate(null)}
            onCompleteDay={async (dateKey) => {
              await updateDayStatus(dateKey, "completed");
            }}
          />
        )}
      </div>

      {/* Selected Day Panel appears FIRST on mobile so tapping Start Studying works immediately */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div ref={dayCardRef} className="order-first lg:order-last space-y-4">
          <div className="surface-card p-5 space-y-4 border-2 border-[var(--brand-secondary)]/40">
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1 font-semibold">
                  <Calendar className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
                  Day {selectedDay.dayNumber} • {formatReadableDate(selectedDay.date)}
                </span>
                <span className="capitalize rounded-full bg-[var(--bg-tint)] px-2.5 py-0.5 font-bold text-[var(--brand-primary)]">
                  {selectedStatus.replace("_", " ")}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-extrabold">{selectedDay.title}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="flex items-center gap-1 text-[var(--text-muted)]">
                  <Clock className="h-3.5 w-3.5" />
                  {selectedDay.recommendedMinutes} min
                </span>
                {dayTheme && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${dayTheme.bgSoftClass} ${dayTheme.textClass}`}>
                    {dayTheme.badgeLabel}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleStartStudying(selectedDay)}
              className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm"
            >
              <Play className="h-4 w-4" />
              <span>Start Studying This Date</span>
              <Sparkles className="h-4 w-4" />
            </button>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Learning Objectives
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                {selectedDay.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Actionable Drill
              </h3>
              <p className="mt-1 text-sm text-[var(--text-primary)]">{selectedDay.actionableDrill}</p>
            </div>

            {selectedDay.categorySlugs.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedDay.categorySlugs.map((slug) => {
                  const cat = CURRICULUM_CATEGORIES.find((c) => c.slug === slug);
                  const th = CATEGORY_THEMES[slug];
                  return (
                    <Link
                      key={slug}
                      href={`/quizzes?category=${slug}`}
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold hover:underline ${th.bgSoftClass} ${th.borderClass} ${th.textClass}`}
                    >
                      Practice {cat?.shortTitle ?? slug} →
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => updateDayStatus(selectedDay.date, "in_progress")}
                className="btn-secondary flex-1 px-3 py-1.5 text-xs"
              >
                In Progress
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => updateDayStatus(selectedDay.date, "completed")}
                className="btn-secondary flex-1 px-3 py-1.5 text-xs"
              >
                Mark Done
              </button>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Reschedule / Create Recovery Task
              </p>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={rescheduleTarget}
                  onChange={(e) => setRescheduleTarget(e.target.value)}
                  className="input-field text-xs"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => createRecoveryTask(selectedDay)}
                  className="btn-secondary flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Recover</span>
                </button>
              </div>
            </div>
          </div>

          {recoveryTasks.length > 0 && (
            <div className="surface-card p-4 space-y-2">
              <h3 className="text-sm font-bold">Recovery Tasks</h3>
              <ul className="space-y-1.5">
                {recoveryTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--border-subtle)] p-2 text-xs"
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.status === "completed"}
                        onChange={() => toggleRecoveryComplete(task)}
                      />
                      <span className={task.status === "completed" ? "line-through text-[var(--text-muted)]" : ""}>
                        {task.title} ({task.target_date})
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* 31-Day Calendar Grid */}
        <div className="order-last lg:order-first lg:col-span-2 space-y-4">
          {STUDY_PHASES.map((phase) => {
            const phaseDays = visibleDays.filter((d) => d.phaseId === phase.id);
            if (phaseDays.length === 0) return null;
            return (
              <div key={phase.id} className="surface-card p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-[var(--brand-primary)]">{phase.title}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{phase.dateRangeLabel} — {phase.goal}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {phaseDays.map((day) => {
                    const st = statusMap.get(day.date)?.status ?? "pending";
                    const isToday = day.date === todayKey;
                    const isSelected = day.date === selectedDay.date;
                    const isMissed = day.date < todayKey && st !== "completed" && st !== "rescheduled";
                    const slug = day.categorySlugs[0];
                    const tileTheme = slug ? CATEGORY_THEMES[slug] : null;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => handleSelectTile(day.date)}
                        className={`rounded-xl border-2 p-2.5 text-left transition-all active:scale-[0.98] ${
                          isSelected
                            ? "border-[var(--brand-secondary)] bg-blue-50/70 dark:bg-blue-950/40"
                            : st === "completed"
                              ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-700 dark:bg-emerald-950/30"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className={tileTheme ? tileTheme.textClass : ""}>{day.date.slice(5)}</span>
                          {st === "completed" && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                          )}
                          {isMissed && (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] font-semibold text-[var(--text-primary)]">
                          {day.title}
                        </p>
                        {isToday && (
                          <span className="mt-1 inline-block rounded-full bg-[var(--brand-primary)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Today
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
