export type FsrsRating = "again" | "hard" | "good" | "easy";

export interface FsrsCardState {
  stability: number; // days
  difficulty: number; // 1.0 - 10.0
  reps: number;
  lapses: number;
  lastReviewAt: string | null;
  dueAt: string;
}

const DEFAULT_WEIGHTS = {
  initialStability: {
    again: 0.25,
    hard: 0.75,
    good: 2.0,
    easy: 4.5,
  },
  initialDifficulty: {
    again: 7.2,
    hard: 6.1,
    good: 4.9,
    easy: 3.4,
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic FSRS-inspired spaced repetition scheduler.
 * Computes updated stability, difficulty, reps/lapses, and next due ISO timestamp.
 */
export function scheduleNextReview(
  current: Partial<FsrsCardState>,
  rating: FsrsRating,
  now: Date = new Date()
): FsrsCardState & { intervalDays: number; intervalLabel: string } {
  const reps = current.reps ?? 0;
  const lapses = current.lapses ?? 0;
  const prevStability = current.stability ?? 0;
  const prevDifficulty = current.difficulty ?? 5.0;

  let nextStability: number;
  let nextDifficulty: number;
  let nextReps = reps + 1;
  let nextLapses = lapses;

  if (reps === 0 || prevStability <= 0) {
    nextStability = DEFAULT_WEIGHTS.initialStability[rating];
    nextDifficulty = DEFAULT_WEIGHTS.initialDifficulty[rating];
    if (rating === "again") {
      nextLapses += 1;
      nextReps = 0;
    }
  } else {
    const difficultyDelta =
      rating === "again" ? 1.15 : rating === "hard" ? 0.45 : rating === "good" ? -0.15 : -0.65;
    nextDifficulty = clamp(prevDifficulty + difficultyDelta, 1.0, 10.0);

    const easeFactor = clamp(1.0 + (10.5 - nextDifficulty) * 0.16, 1.15, 2.75);
    if (rating === "again") {
      nextStability = clamp(prevStability * 0.35, 0.2, 2.0);
      nextLapses += 1;
      nextReps = 0;
    } else if (rating === "hard") {
      nextStability = clamp(prevStability * 1.2, 0.5, 180);
    } else if (rating === "good") {
      nextStability = clamp(prevStability * easeFactor, 1.0, 365);
    } else {
      nextStability = clamp(prevStability * easeFactor * 1.35, 2.0, 365);
    }
  }

  const intervalMs = Math.round(nextStability * 86_400_000);
  const dueDate = new Date(now.getTime() + intervalMs);

  return {
    stability: Number(nextStability.toFixed(2)),
    difficulty: Number(nextDifficulty.toFixed(2)),
    reps: nextReps,
    lapses: nextLapses,
    lastReviewAt: now.toISOString(),
    dueAt: dueDate.toISOString(),
    intervalDays: Number(nextStability.toFixed(2)),
    intervalLabel: formatIntervalLabel(nextStability),
  };
}

export function formatIntervalLabel(days: number): string {
  if (days < 1) {
    const hours = Math.max(1, Math.round(days * 24));
    return `${hours} hr${hours === 1 ? "" : "s"}`;
  }
  const rounded = Math.round(days);
  return `${rounded} day${rounded === 1 ? "" : "s"}`;
}
