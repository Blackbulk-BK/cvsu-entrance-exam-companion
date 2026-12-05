"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CURRICULUM_CATEGORIES, type CategorySlug } from "@/lib/curriculum/data";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { AudioOverviewPlayer } from "@/components/AudioOverviewPlayer";
import { DomainVectorBadge } from "@/components/VectorIllustrations";
import { CATEGORY_THEMES } from "@/lib/gamification";
import { useSound } from "@/components/SoundProvider";
import { CheckCircle2, Circle, Clock } from "lucide-react";

export function ModulesClient({
  userId,
  initialTopicStates,
}: {
  userId: string;
  initialTopicStates: Record<string, "not_started" | "in_progress" | "mastered">;
}) {
  const { play } = useSound();
  const [selectedCat, setSelectedCat] = useState<CategorySlug>("numerical");
  const [topicStates, setTopicStates] = useState(initialTopicStates);

  const category = CURRICULUM_CATEGORIES.find((c) => c.slug === selectedCat) ?? CURRICULUM_CATEGORIES[0];

  const cycleTopicStatus = async (catSlug: CategorySlug, topicSlug: string) => {
    const current = topicStates[topicSlug] ?? "not_started";
    const next =
      current === "not_started"
        ? "in_progress"
        : current === "in_progress"
          ? "mastered"
          : "not_started";

    setTopicStates((prev) => ({ ...prev, [topicSlug]: next }));
    if (next === "mastered") play("levelup");
    else play("click");

    const supabase = createBrowserSupabaseClient();
    await supabase.from("topic_progress").upsert(
      {
        user_id: userId,
        category_slug: catSlug,
        topic_slug: topicSlug,
        status: next,
        mastery_score: next === "mastered" ? 100 : next === "in_progress" ? 50 : 0,
        last_studied_at: new Date().toISOString(),
      },
      { onConflict: "user_id,topic_slug" }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Verified Curriculum &amp; Strategies
        </p>
        <h1 className="text-2xl font-bold">Learning Modules</h1>
      </div>

      {/* Domain Tabs */}
      <div className="flex flex-wrap gap-2">
        {CURRICULUM_CATEGORIES.map((cat) => {
          const th = CATEGORY_THEMES[cat.slug];
          const active = cat.slug === selectedCat;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                play("click");
                setSelectedCat(cat.slug);
              }}
              className={
                active
                  ? `btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs`
                  : `btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs ${th.borderClass}`
              }
            >
              <DomainVectorBadge slug={cat.slug} className="h-5 w-5" />
              <span>
                {cat.shortTitle}
                {cat.isSafetyNet ? " (Safety Net)" : ""}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Overview */}
      <div className="surface-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <DomainVectorBadge slug={category.slug} className="h-11 w-11 shrink-0" />
            <div>
              <h2 className="text-xl font-extrabold text-[var(--brand-primary)]">{category.title}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {category.timeLimitMinutes} min strict limit
                </span>
                <span>Typical density: {category.typicalItems}</span>
                <span className="rounded bg-[var(--bg-muted)] px-2 py-0.5">
                  Source: Master Study Guide
                </span>
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/quizzes?category=${category.slug}`} className="btn-primary px-3 py-1.5 text-xs">
              Practice {category.shortTitle}
            </Link>
            <Link href={`/coach?category=${category.slug}`} className="btn-secondary px-3 py-1.5 text-xs">
              Ask AI Coach
            </Link>
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{category.description}</p>
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
            Key Exam Strategy — {category.strategyName}
          </p>
          <p className="mt-1 text-sm text-[var(--text-primary)]">{category.strategySummary}</p>
        </div>
        <AudioOverviewPlayer
          key={category.slug}
          topicTitle={category.title}
          categorySlug={category.slug}
          lessonContext={`${category.description} Strategy: ${category.strategyName} (${category.strategySummary}). Subtopics: ${category.subtopics.map((s) => `${s.title}: ${s.keyRules.join(" ")} Example: ${s.workedExample.prompt} -> ${s.workedExample.answer}`).join(" | ")}`}
          fallbackScript={`${category.title}. Time limit is ${category.timeLimitMinutes} minutes for ${category.typicalItems}. ${category.description} Key strategy: ${category.strategyName}. ${category.strategySummary}`}
        />
      </div>

      {/* Subtopics */}
      <div className="grid gap-4 lg:grid-cols-2">
        {category.subtopics.map((sub) => {
          const st = topicStates[sub.id] ?? "not_started";
          return (
            <div key={sub.id} className="surface-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold">{sub.title}</h3>
                <button
                  type="button"
                  onClick={() => cycleTopicStatus(category.slug, sub.id)}
                  className="btn-secondary flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-xs"
                >
                  {st === "mastered" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  )}
                  <span className="capitalize">{st.replace("_", " ")}</span>
                </button>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">{sub.summary}</p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                {sub.keyRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">
                  Worked Example: {sub.workedExample.prompt}
                </p>
                {sub.workedExample.steps.map((step) => (
                  <p key={step} className="text-[var(--text-secondary)]">
                    • {step}
                  </p>
                ))}
                <p className="font-semibold text-[var(--brand-primary)]">
                  Answer: {sub.workedExample.answer}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
