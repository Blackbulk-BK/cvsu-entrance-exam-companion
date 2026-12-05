"use client";

import React, { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useSound } from "@/components/SoundProvider";
import { CheckCircle2, Plus, Sparkles, Target, Trophy } from "lucide-react";

export interface GoalRecord {
  id: string;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  completed: boolean;
}

const QUICK_GOAL_TEMPLATES = [
  { title: "Study 30 active minutes today", target: 30, unit: "minutes" },
  { title: "Complete 3 days on the 31-day plan", target: 3, unit: "days" },
  { title: "Answer 50 practice questions", target: 50, unit: "questions" },
  { title: "Review 20 flashcards with FSRS", target: 20, unit: "cards" },
];

export function AchievementsClient({
  userId,
  milestones,
  initialGoals,
}: {
  userId: string;
  milestones: Array<{ key: string; title: string; description: string; unlocked: boolean }>;
  initialGoals: GoalRecord[];
}) {
  const { play } = useSound();
  const [goals, setGoals] = useState<GoalRecord[]>(initialGoals);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState(50);
  const [unit, setUnit] = useState("questions");

  const createGoalRecord = async (goalTitle: string, goalTarget: number, goalUnit: string) => {
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("user_goals")
      .insert({
        user_id: userId,
        title: goalTitle.trim(),
        target_value: goalTarget,
        current_value: 0,
        unit: goalUnit,
      })
      .select("id, title, target_value, current_value, unit, completed")
      .single();
    if (data) {
      play("click");
      setGoals((prev) => [data as GoalRecord, ...prev]);
    }
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createGoalRecord(title, target, unit);
    setTitle("");
  };

  const incrementGoal = async (goal: GoalRecord) => {
    const step = goal.target_value >= 20 ? 5 : 1;
    const nextVal = Math.min(goal.target_value, Number(goal.current_value) + step);
    const nextCompleted = nextVal >= goal.target_value;
    const supabase = createBrowserSupabaseClient();
    await supabase
      .from("user_goals")
      .update({ current_value: nextVal, completed: nextCompleted })
      .eq("id", goal.id);
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goal.id ? { ...g, current_value: nextVal, completed: nextCompleted } : g
      )
    );
    play(nextCompleted ? "levelup" : "correct");
  };

  const toggleGoal = async (goal: GoalRecord) => {
    const next = !goal.completed;
    const supabase = createBrowserSupabaseClient();
    await supabase
      .from("user_goals")
      .update({ completed: next, current_value: next ? goal.target_value : 0 })
      .eq("id", goal.id);
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goal.id
          ? { ...g, completed: next, current_value: next ? g.target_value : 0 }
          : g
      )
    );
    if (next) play("levelup");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          Playful Milestones &amp; Personal Targets
        </p>
        <h1 className="text-2xl font-extrabold">Goals &amp; Achievements</h1>
      </div>

      {/* Milestone Badges */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map((m) => (
          <div
            key={m.key}
            className={`surface-card p-4 space-y-1.5 ${
              m.unlocked
                ? "border-amber-400 bg-amber-50/70 dark:border-amber-600 dark:bg-amber-950/30"
                : "opacity-80"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">{m.title}</span>
              <Trophy
                className={`h-5 w-5 ${m.unlocked ? "text-amber-500" : "text-[var(--text-muted)]"}`}
              />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{m.description}</p>
            <p className={`text-[11px] font-bold ${m.unlocked ? "text-amber-600 dark:text-amber-400" : "text-[var(--text-muted)]"}`}>
              {m.unlocked ? "Unlocked! ★" : "In Progress"}
            </p>
          </div>
        ))}
      </section>

      {/* Goals Section */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-5 space-y-4">
          <form onSubmit={addGoal} className="space-y-3">
            <h2 className="text-base font-bold flex items-center gap-1.5">
              <Target className="h-4 w-4 text-blue-600" />
              <span>Add Personal Goal</span>
            </h2>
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
              <span>Add Custom Goal</span>
            </button>
          </form>

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
            <p className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-violet-500" />
              <span>1-Tap Goal Presets</span>
            </p>
            <div className="space-y-1.5">
              {QUICK_GOAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => void createGoalRecord(tpl.title, tpl.target, tpl.unit)}
                  className="btn-secondary block w-full text-left px-2.5 py-1.5 text-xs"
                >
                  + {tpl.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="surface-card p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-bold">Active Goals</h2>
          {goals.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No personal goals added yet. Pick a 1-tap preset on the left or create your own!
            </p>
          ) : (
            <ul className="space-y-2.5">
              {goals.map((g) => {
                const pct = Math.min(
                  100,
                  Math.round((Number(g.current_value) / Math.max(1, Number(g.target_value))) * 100)
                );
                return (
                  <li
                    key={g.id}
                    className={`rounded-xl border-2 p-3 text-xs space-y-2 ${
                      g.completed
                        ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-700 dark:bg-emerald-950/20"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={g.completed ? "line-through text-[var(--text-muted)] font-semibold" : "font-bold text-sm"}>
                        {g.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!g.completed && (
                          <button
                            type="button"
                            onClick={() => void incrementGoal(g)}
                            className="btn-secondary px-2.5 py-1 text-[11px]"
                          >
                            +{g.target_value >= 20 ? 5 : 1} {g.unit}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void toggleGoal(g)}
                          className="btn-secondary flex items-center gap-1 px-2.5 py-1 text-[11px]"
                        >
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${g.completed ? "text-[var(--success)]" : "text-[var(--text-muted)]"}`}
                          />
                          <span>{g.completed ? "Done" : "Complete"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>
                          {g.current_value} / {g.target_value} {g.unit}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
