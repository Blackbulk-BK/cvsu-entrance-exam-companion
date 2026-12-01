import { CURRICULUM_CATEGORIES, STUDY_PLAN_DAYS, type CategorySlug } from "@/lib/curriculum/data";
import { computeStudyStreak, toDateKeyInTimezone, APP_TIMEZONE } from "@/lib/manila-time";

export interface RawUserProgressData {
  sessions: Array<{ active_seconds: number; ended_at: string; category_slug: string | null }>;
  dayStatuses: Array<{ scheduled_date: string; status: string }>;
  topicProgress: Array<{ category_slug: string; topic_slug: string; status: string; mastery_score: number }>;
  quizAttempts: Array<{
    category_slug: string;
    total_questions: number;
    correct_count: number;
    score_percent: number;
    duration_seconds: number;
    created_at: string;
    mode: string;
  }>;
  examAttempts: Array<{
    id: string;
    overall_percent: number;
    total_questions: number;
    total_correct: number;
    status: string;
    completed_at: string | null;
  }>;
  flashcardReviews: Array<{ reviewed_at: string; rating: string }>;
}

export interface ReadinessBreakdown {
  score: number | null;
  curriculumCoveragePct: number;
  practiceAccuracyPct: number | null;
  recentMockPct: number | null;
  consistencyPct: number;
  hasSufficientData: boolean;
  explanation: string;
}

export interface DashboardMetrics {
  totalTrackedMinutes: number;
  sessionCount: number;
  topicsCompleted: number;
  topicsTotal: number;
  questionsAnswered: number;
  overallAccuracyPct: number | null;
  averageQuizScorePct: number | null;
  flashcardsReviewed: number;
  studyStreakDays: number;
  curriculumCompletionPct: number;
  categoryBreakdown: Array<{
    slug: CategorySlug;
    title: string;
    attempts: number;
    accuracyPct: number | null;
    studyMinutes: number;
  }>;
  strongestCategory: string | null;
  weakestCategory: string | null;
  dailyDurationLast7: Array<{ dateKey: string; minutes: number }>;
  readiness: ReadinessBreakdown;
}

export function computeDashboardMetrics(
  raw: RawUserProgressData,
  todayKey: string = toDateKeyInTimezone(new Date(), APP_TIMEZONE)
): DashboardMetrics {
  const totalSeconds = raw.sessions.reduce((acc, s) => acc + (s.active_seconds || 0), 0);
  const totalTrackedMinutes = Math.round(totalSeconds / 60);
  const sessionCount = raw.sessions.length;

  const completedTopicsSet = new Set(
    raw.topicProgress.filter((t) => t.status === "mastered").map((t) => t.topic_slug)
  );
  const topicsTotal = 17;
  const topicsCompleted = completedTopicsSet.size;

  const questionsFromQuizzes = raw.quizAttempts.reduce((acc, q) => acc + q.total_questions, 0);
  const correctFromQuizzes = raw.quizAttempts.reduce((acc, q) => acc + q.correct_count, 0);
  const completedMocks = raw.examAttempts.filter((e) => e.status === "completed");
  const questionsFromMocks = completedMocks.reduce((acc, e) => acc + e.total_questions, 0);
  const correctFromMocks = completedMocks.reduce((acc, e) => acc + e.total_correct, 0);

  const questionsAnswered = questionsFromQuizzes + questionsFromMocks;
  const totalCorrect = correctFromQuizzes + correctFromMocks;

  const overallAccuracyPct =
    questionsAnswered > 0 ? Number(((totalCorrect / questionsAnswered) * 100).toFixed(1)) : null;

  const averageQuizScorePct =
    raw.quizAttempts.length > 0
      ? Number(
          (
            raw.quizAttempts.reduce((acc, q) => acc + Number(q.score_percent), 0) /
            raw.quizAttempts.length
          ).toFixed(1)
        )
      : null;

  const flashcardsReviewed = raw.flashcardReviews.length;

  const completedDaysCount = raw.dayStatuses.filter((d) => d.status === "completed").length;
  const curriculumCompletionPct = Number(
    ((completedDaysCount / STUDY_PLAN_DAYS.length) * 100).toFixed(1)
  );

  // Streak computed strictly from persisted activity timestamps in Asia/Manila
  const activityDates = [
    ...raw.sessions.map((s) => toDateKeyInTimezone(new Date(s.ended_at), APP_TIMEZONE)),
    ...raw.quizAttempts.map((q) => toDateKeyInTimezone(new Date(q.created_at), APP_TIMEZONE)),
    ...raw.flashcardReviews.map((f) => toDateKeyInTimezone(new Date(f.reviewed_at), APP_TIMEZONE)),
  ];
  const studyStreakDays = computeStudyStreak(activityDates, todayKey);

  const categoryBreakdown = CURRICULUM_CATEGORIES.map((cat) => {
    const catAttempts = raw.quizAttempts.filter((q) => q.category_slug === cat.slug);
    const catQs = catAttempts.reduce((a, q) => a + q.total_questions, 0);
    const catCorrect = catAttempts.reduce((a, q) => a + q.correct_count, 0);
    const catSec = raw.sessions
      .filter((s) => s.category_slug === cat.slug)
      .reduce((a, s) => a + s.active_seconds, 0);
    return {
      slug: cat.slug,
      title: cat.shortTitle,
      attempts: catAttempts.length,
      accuracyPct: catQs > 0 ? Number(((catCorrect / catQs) * 100).toFixed(1)) : null,
      studyMinutes: Math.round(catSec / 60),
    };
  });

  const measuredCategories = categoryBreakdown.filter((c) => c.accuracyPct !== null);
  measuredCategories.sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0));
  const strongestCategory = measuredCategories[0]?.title ?? null;
  const weakestCategory =
    measuredCategories.length > 1
      ? measuredCategories[measuredCategories.length - 1].title
      : measuredCategories[0]?.title ?? null;

  // Last 7 days duration series
  const dailyMap = new Map<string, number>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - offset);
    dailyMap.set(toDateKeyInTimezone(d, APP_TIMEZONE), 0);
  }
  for (const s of raw.sessions) {
    const key = toDateKeyInTimezone(new Date(s.ended_at), APP_TIMEZONE);
    if (dailyMap.has(key)) {
      dailyMap.set(key, (dailyMap.get(key) ?? 0) + Math.round(s.active_seconds / 60));
    }
  }
  const dailyDurationLast7 = Array.from(dailyMap.entries()).map(([dateKey, minutes]) => ({
    dateKey,
    minutes,
  }));

  // Transparent readiness indicator (never claimed as an official CvSU score)
  const recentMockPct =
    completedMocks.length > 0 ? Number(completedMocks[0].overall_percent) : null;
  const activeDaysLast14 = new Set(activityDates).size;
  const consistencyPct = Math.min(100, Number(((activeDaysLast14 / 14) * 100).toFixed(1)));
  const hasSufficientData = questionsAnswered >= 10 && sessionCount >= 1;

  let readinessScore: number | null = null;
  if (hasSufficientData) {
    const covWeight = 0.25 * curriculumCompletionPct;
    const accWeight = 0.35 * (overallAccuracyPct ?? 0);
    const mockWeight = 0.25 * (recentMockPct ?? overallAccuracyPct ?? 0);
    const conWeight = 0.15 * consistencyPct;
    readinessScore = Number((covWeight + accWeight + mockWeight + conWeight).toFixed(1));
  }

  return {
    totalTrackedMinutes,
    sessionCount,
    topicsCompleted,
    topicsTotal,
    questionsAnswered,
    overallAccuracyPct,
    averageQuizScorePct,
    flashcardsReviewed,
    studyStreakDays,
    curriculumCompletionPct,
    categoryBreakdown,
    strongestCategory,
    weakestCategory,
    dailyDurationLast7,
    readiness: {
      score: readinessScore,
      curriculumCoveragePct: curriculumCompletionPct,
      practiceAccuracyPct: overallAccuracyPct,
      recentMockPct,
      consistencyPct,
      hasSufficientData,
      explanation:
        "Calculated transparently from 25% curriculum coverage + 35% practice accuracy + 25% recent mock score + 15% study consistency. Personal pacing metric only — not an official CvSU admission score or guarantee.",
    },
  };
}
