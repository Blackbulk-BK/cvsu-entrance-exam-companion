import type { CategorySlug } from "@/lib/curriculum/data";

export interface CategoryThemeSpec {
  accentHex: string;
  bgSoftClass: string;
  borderClass: string;
  textClass: string;
  badgeLabel: string;
}

export const CATEGORY_THEMES: Record<CategorySlug, CategoryThemeSpec> = {
  numerical: {
    accentHex: "#16a34a",
    bgSoftClass: "bg-emerald-50 dark:bg-emerald-950/40",
    borderClass: "border-emerald-300 dark:border-emerald-700",
    textClass: "text-emerald-700 dark:text-emerald-300",
    badgeLabel: "Math Sprint",
  },
  verbal: {
    accentHex: "#2563eb",
    bgSoftClass: "bg-blue-50 dark:bg-blue-950/40",
    borderClass: "border-blue-300 dark:border-blue-700",
    textClass: "text-blue-700 dark:text-blue-300",
    badgeLabel: "Word Power",
  },
  abstract: {
    accentHex: "#7c3aed",
    bgSoftClass: "bg-violet-50 dark:bg-violet-950/40",
    borderClass: "border-violet-300 dark:border-violet-700",
    textClass: "text-violet-700 dark:text-violet-300",
    badgeLabel: "Pattern Lab",
  },
  spatial: {
    accentHex: "#0d9488",
    bgSoftClass: "bg-teal-50 dark:bg-teal-950/40",
    borderClass: "border-teal-300 dark:border-teal-700",
    textClass: "text-teal-700 dark:text-teal-300",
    badgeLabel: "3D Vision",
  },
  mechanical: {
    accentHex: "#ea580c",
    bgSoftClass: "bg-orange-50 dark:bg-orange-950/40",
    borderClass: "border-orange-300 dark:border-orange-700",
    textClass: "text-orange-700 dark:text-orange-300",
    badgeLabel: "Physics Gear",
  },
  clerical: {
    accentHex: "#d97706",
    bgSoftClass: "bg-amber-50 dark:bg-amber-950/40",
    borderClass: "border-amber-300 dark:border-amber-700",
    textClass: "text-amber-700 dark:text-amber-300",
    badgeLabel: "Speed Scan",
  },
  science: {
    accentHex: "#db2777",
    bgSoftClass: "bg-pink-50 dark:bg-pink-950/40",
    borderClass: "border-pink-300 dark:border-pink-700",
    textClass: "text-pink-700 dark:text-pink-300",
    badgeLabel: "Safety Net",
  },
};

export interface XpLevelSummary {
  totalXp: number;
  level: number;
  rankTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
}

const RANK_TITLES = [
  "Freshman Explorer",
  "Speed Learner",
  "Pattern Hunter",
  "Sprint Scholar",
  "Indang Challenger",
  "Aptitude Ace",
  "CvSU Trailblazer",
];

/**
 * Computes transparent XP & Level strictly from real persisted activity counts.
 */
export function computeXpSummary(input: {
  trackedMinutes: number;
  questionsAnswered: number;
  completedDays: number;
  flashcardsReviewed: number;
}): XpLevelSummary {
  const totalXp =
    input.trackedMinutes * 10 +
    input.questionsAnswered * 15 +
    input.completedDays * 60 +
    input.flashcardsReviewed * 5;

  const xpPerLevel = 250;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const xpIntoLevel = totalXp % xpPerLevel;
  const progressPct = Math.round((xpIntoLevel / xpPerLevel) * 100);
  const rankTitle = RANK_TITLES[Math.min(level - 1, RANK_TITLES.length - 1)];

  return {
    totalXp,
    level,
    rankTitle,
    xpIntoLevel,
    xpForNextLevel: xpPerLevel,
    progressPct,
  };
}
