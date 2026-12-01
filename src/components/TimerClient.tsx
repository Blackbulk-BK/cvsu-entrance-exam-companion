"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CURRICULUM_CATEGORIES } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Play, Pause, RotateCcw, Save, Trash2 } from "lucide-react";

type TimerMode = "stopwatch" | "countdown" | "pomodoro" | "exam_5min" | "custom";

export interface SessionRecord {
  id: string;
  mode: TimerMode;
  category_slug: string | null;
  active_seconds: number;
  ended_at: string;
  notes: string | null;
}

const MODE_PRESETS: Record<TimerMode, { label: string; seconds: number }> = {
  exam_5min: { label: "5-Min CvSU Sprint", seconds: 300 },
  pomodoro: { label: "Pomodoro (25m)", seconds: 1500 },
  countdown: { label: "Break / Short (5m)", seconds: 300 },
  custom: { label: "Custom Countdown", seconds: 900 },
  stopwatch: { label: "Stopwatch (Count Up)", seconds: 0 },
};

export function TimerClient({
  userId,
  initialSessions,
}: {
  userId: string;
  initialSessions: SessionRecord[];
}) {
  const [mode, setMode] = useState<TimerMode>("exam_5min");
  const [customMinutes, setCustomMinutes] = useState(15);
  const [categorySlug, setCategorySlug] = useState<string>("numerical");
  const [running, setRunning] = useState(false);
  const [elapsedActiveSeconds, setElapsedActiveSeconds] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [hiddenPauseNotice, setHiddenPauseNotice] = useState(false);
  const [sessionNotes, setSessionNotes] = useState("");
  const [sessions, setSessions] = useState<SessionRecord[]>(initialSessions);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const startedAtRef = useRef<string | null>(null);

  const targetSeconds =
    mode === "custom" ? Math.max(60, customMinutes * 60) : MODE_PRESETS[mode].seconds;

  // Pause active tracking transparently when tab becomes hidden so idle open tabs don't inflate study time
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && running) {
        setRunning(false);
        setHiddenPauseNotice(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    if (!startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
    const id = window.setInterval(() => {
      setElapsedActiveSeconds((prev) => {
        const next = prev + 1;
        if (mode !== "stopwatch" && next >= targetSeconds) {
          setRunning(false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, targetSeconds]);

  useEffect(() => {
    if (running || elapsedActiveSeconds === 0) return;
    const id = window.setInterval(() => {
      setPausedSeconds((p) => p + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, elapsedActiveSeconds]);

  const displayedSeconds =
    mode === "stopwatch" ? elapsedActiveSeconds : Math.max(0, targetSeconds - elapsedActiveSeconds);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const resetTimer = () => {
    setRunning(false);
    setElapsedActiveSeconds(0);
    setPausedSeconds(0);
    setHiddenPauseNotice(false);
    startedAtRef.current = null;
  };

  const saveSession = async () => {
    if (elapsedActiveSeconds < 10) return;
    const supabase = createBrowserSupabaseClient();
    const endedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from("study_sessions")
      .insert({
        user_id: userId,
        mode,
        category_slug: categorySlug || null,
        active_seconds: elapsedActiveSeconds,
        paused_seconds: pausedSeconds,
        notes: sessionNotes.trim(),
        started_at: startedAtRef.current ?? endedAt,
        ended_at: endedAt,
      })
      .select("id, mode, category_slug, active_seconds, ended_at, notes")
      .single();

    if (!error && data) {
      setSessions((prev) => [data as SessionRecord, ...prev]);
      setSavedBanner(`Saved ${formatClock(elapsedActiveSeconds)} active study session.`);
      setSessionNotes("");
      resetTimer();
    }
  };

  const isOneMinuteWarning =
    mode === "exam_5min" && running && targetSeconds - elapsedActiveSeconds <= 60 && targetSeconds - elapsedActiveSeconds > 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Active Study Time Tracker
        </p>
        <h1 className="text-2xl font-bold">Study Timer</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-6 lg:col-span-2 space-y-5">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MODE_PRESETS) as TimerMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  resetTimer();
                }}
                className={mode === m ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}
              >
                {MODE_PRESETS[m].label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Associated Subject Domain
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
            {mode === "custom" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Custom Minutes
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value) || 15)}
                  className="input-field text-sm"
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-6 text-center space-y-2">
            <p className="font-mono text-5xl font-bold tracking-tight text-[var(--text-primary)]">
              {formatClock(displayedSeconds)}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Active elapsed: {formatClock(elapsedActiveSeconds)} • Paused: {formatClock(pausedSeconds)}
            </p>
            {isOneMinuteWarning && (
              <p className="text-xs font-semibold text-[var(--accent-gold)]">
                1-Minute Warning: Switch to final sweep!
              </p>
            )}
            {hiddenPauseNotice && (
              <p className="text-xs text-[var(--accent-gold)]">
                Timer paused automatically when tab lost visibility so inactive browser time is not counted.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setHiddenPauseNotice(false);
                setRunning(!running);
              }}
              className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{running ? "Pause" : elapsedActiveSeconds > 0 ? "Resume" : "Start"}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Discard / Reset</span>
            </button>
            <button
              type="button"
              disabled={elapsedActiveSeconds < 10}
              onClick={saveSession}
              className="btn-secondary flex items-center gap-1.5 px-3 py-2 text-sm"
            >
              <Save className="h-4 w-4" />
              <span>Save Session</span>
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Session Note (optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Completed 25 decimal subtraction drills"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              className="input-field text-sm"
            />
          </div>

          {savedBanner && (
            <div className="rounded border border-[var(--brand-secondary)] bg-[var(--bg-tint)] p-3 text-sm flex items-center justify-between">
              <span>{savedBanner}</span>
              <Link href="/saved-learnings" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">
                Log reflection / Save learning →
              </Link>
            </div>
          )}
        </div>

        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Sessions</h2>
            <RotateCcw className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          {sessions.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No saved sessions yet. Track at least 10 active seconds and click Save Session.
            </p>
          ) : (
            <ul className="space-y-2">
              {sessions.slice(0, 12).map((s) => (
                <li key={s.id} className="rounded border border-[var(--border-subtle)] p-2.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{s.category_slug ?? "general"} ({s.mode})</span>
                    <span className="text-[var(--brand-primary)]">{Math.round(s.active_seconds / 60)}m {s.active_seconds % 60}s</span>
                  </div>
                  {s.notes && <p className="mt-1 text-[var(--text-secondary)]">{s.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
