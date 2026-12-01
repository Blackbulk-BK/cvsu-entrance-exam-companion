"use client";

import React, { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { CheckCircle2, Plus, Trophy } from "lucide-react";

export interface GoalRecord {
  id: string;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  completed: boolean;
}

export function AchievementsClient({
  userId,
  milestones,
  initialGoals,
}: {
  userId: string;
  milestones: Array<{ key: string; title: string; description: string; unlocked: boolean }>;
  initialGoals: GoalRecord[];
}) {
  const [goals, setGoals] = useState<GoalRecord[]>(initialGoals);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState(50);
  const [unit, setUnit] = useState("questions");

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("user_goals")
      .insert({ user_id: userId, title: title.trim(), target_value: target, unit })
      .select("id, title, target_value, current_value, unit, completed")
      .single();
    if (data) {
      setGoals((prev) => [data as GoalRecord, ...prev]);
      setTitle("");
    }
  };

  const toggleGoal = async (goal: GoalRecord) => {
    const next = !goal.completed;
    const supabase = createBrowserSupabaseClient();
    await supabase
      .from("user_goals")
      .update({ completed: next, current_value: next ? goal.target_value : goal.current_value })
      .eq("id", goal.id);
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? { ...g, completed: next } : g)));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Verified Study Milestones
        </p>
        <h1 className="text-2xl font-bold">Achievements &amp; Personal Goals</h1>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map((m) => (
          <div
            key={m.key}
            className={`surface-card p-4 space-y-1.5 ${
              m.unlocked ? "border-[var(--brand-primary)] bg-[var(--bg-tint)]" : "opacity-75"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{m.title}</span>
              <Trophy
                className={`h-4 w-4 ${m.unlocked ? "text-[var(--accent-gold)]" : "text-[var(--text-muted)]"}`}
              />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{m.description}</p>
            <p className="text-[11px] font-semibold text-[var(--brand-primary)]">
              {m.unlocked ? "Unlocked" : "In Progress"}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={addGoal} className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Add Personal Study Goal</h2>
          <input
            type="text"
            required
            placeholder="e.g., Answer 100 Verbal S/D items"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value) || 1)}
              className="input-field text-xs"
            />
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <button type="submit" className="btn-primary flex w-full items-center justify-center gap-1 py-2 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Goal</span>
          </button>
        </form>

        <div className="surface-card p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold">Active Goals</h2>
          {goals.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No personal goals added yet.</p>
          ) : (
            <ul className="space-y-2">
              {goals.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => toggleGoal(g)}
                    className="flex w-full items-center justify-between rounded border border-[var(--border-subtle)] p-3 text-left text-xs hover:bg-[var(--bg-muted)]"
                  >
                    <span className={g.completed ? "line-through text-[var(--text-muted)]" : "font-medium"}>
                      {g.title} ({g.target_value} {g.unit})
                    </span>
                    <CheckCircle2
                      className={`h-4 w-4 ${g.completed ? "text-[var(--success)]" : "text-[var(--text-muted)]"}`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
