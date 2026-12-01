"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  STUDY_PHASES,
  STUDY_PLAN_DAYS,
  CURRICULUM_CATEGORIES,
  type StudyPlanDay,
} from "@/lib/curriculum/data";
import { formatReadableDate } from "@/lib/manila-time";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Calendar, CheckCircle2, Clock, AlertTriangle, RotateCcw, Play } from "lucide-react";
import { DayStudyWorkspace } from "@/components/DayStudyWorkspace";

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
  initialStatuses,
  initialRecoveryTasks,
  cycleStart,
  cycleEnd,
}: {
  userId: string;
  todayKey: string;
  initialSelectedDate?: string;
  initialStatuses: DayStatusRecord[];
  initialRecoveryTasks: RecoveryTaskRecord[];
  cycleStart: string;
  cycleEnd: string;
}) {
  const [statuses, setStatuses] = useState<DayStatusRecord[]>(initialStatuses);
  const [recoveryTasks, setRecoveryTasks] = useState<RecoveryTaskRecord[]>(initialRecoveryTasks);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState<string>(
    initialSelectedDate && STUDY_PLAN_DAYS.some((d) => d.date === initialSelectedDate)
      ? initialSelectedDate
      : STUDY_PLAN_DAYS.some((d) => d.date === todayKey)
        ? todayKey
        : STUDY_PLAN_DAYS[0].date
  );
  const [rescheduleTarget, setRescheduleTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [studyingDate, setStudyingDate] = useState<string | null>(null);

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
      }
    } finally {
      setSaving(false);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Cycle: {cycleStart} to {cycleEnd} (Asia/Manila)
          </p>
          <h1 className="text-2xl font-bold">31-Day Study Calendar</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMode("month")}
            className={viewMode === "month" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            31-Day View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("week")}
            className={viewMode === "week" ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
          >
            Weekly View
          </button>
          <button
            type="button"
            onClick={requestNotifications}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            Enable Reminders
          </button>
        </div>
      </div>

      {notifStatus && (
        <p className="text-xs text-[var(--text-secondary)]">{notifStatus}</p>
      )}

      {missedDays.length > 0 && (
        <div className="surface-card border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-gold)]">
            <AlertTriangle className="h-4 w-4" />
            <span>{missedDays.length} missed scheduled day(s) detected (original schedule preserved)</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Select any missed day below to create a recovery task without erasing your original 31-day curriculum.
          </p>
        </div>
      )}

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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 space-y-4">
          {STUDY_PHASES.map((phase) => {
            const phaseDays = visibleDays.filter((d) => d.phaseId === phase.id);
            if (phaseDays.length === 0) return null;
            return (
              <div key={phase.id} className="surface-card p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--brand-primary)]">{phase.title}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{phase.dateRangeLabel} — {phase.goal}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {phaseDays.map((day) => {
                    const st = statusMap.get(day.date)?.status ?? "pending";
                    const isToday = day.date === todayKey;
                    const isSelected = day.date === selectedDay.date;
                    const isMissed = day.date < todayKey && st !== "completed" && st !== "rescheduled";

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDate(day.date)}
                        className={`rounded-md border p-2.5 text-left transition-colors ${
                          isSelected
                            ? "border-[var(--brand-primary)] bg-[var(--bg-tint)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span>{day.date.slice(5)}</span>
                          {st === "completed" && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                          )}
                          {isMissed && (
                            <AlertTriangle className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] font-medium text-[var(--text-primary)]">
                          {day.title}
                        </p>
                        {isToday && (
                          <span className="mt-1 inline-block rounded bg-[var(--brand-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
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

        {/* Selected Day Entry Panel */}
        <div className="space-y-4">
          <div className="surface-card p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Day {selectedDay.dayNumber} • {formatReadableDate(selectedDay.date)}
                </span>
                <span className="capitalize font-semibold text-[var(--brand-primary)]">
                  {selectedStatus.replace("_", " ")}
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-bold">{selectedDay.title}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5" />
                Recommended: {selectedDay.recommendedMinutes} minutes
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Learning Objectives
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                {selectedDay.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Actionable Drill
              </h3>
              <p className="mt-1 text-sm text-[var(--text-primary)]">{selectedDay.actionableDrill}</p>
            </div>

            {selectedDay.categorySlugs.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedDay.categorySlugs.map((slug) => {
                  const cat = CURRICULUM_CATEGORIES.find((c) => c.slug === slug);
                  return (
                    <Link
                      key={slug}
                      href={`/quizzes?category=${slug}`}
                      className="rounded bg-[var(--bg-tint)] px-2 py-1 text-xs font-medium text-[var(--brand-primary)] hover:underline"
                    >
                      Practice {cat?.shortTitle ?? slug} →
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setStudyingDate(selectedDay.date);
                  if (selectedStatus === "pending") {
                    void updateDayStatus(selectedDay.date, "in_progress");
                  }
                }}
                className="btn-primary flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start Studying This Date</span>
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => updateDayStatus(selectedDay.date, "in_progress")}
                  className="btn-secondary flex-1 px-3 py-1.5 text-xs"
                >
                  Mark In Progress
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => updateDayStatus(selectedDay.date, "completed")}
                  className="btn-secondary flex-1 px-3 py-1.5 text-xs"
                >
                  Mark Completed
                </button>
              </div>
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

            <div className="flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <Link href="/flashcards" className="text-[var(--brand-primary)] hover:underline">
                Flashcards
              </Link>
              <Link href="/notes" className="text-[var(--brand-primary)] hover:underline">
                My Notes
              </Link>
              <Link href="/saved-learnings" className="text-[var(--brand-primary)] hover:underline">
                Save What You Learn
              </Link>
              <Link href="/timer" className="text-[var(--brand-primary)] hover:underline">
                Study Timer
              </Link>
            </div>
          </div>

          {recoveryTasks.length > 0 && (
            <div className="surface-card p-4 space-y-2">
              <h3 className="text-sm font-semibold">Recovery Tasks</h3>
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
      </div>
    </div>
  );
}
