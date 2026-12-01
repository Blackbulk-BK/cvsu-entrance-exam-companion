import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/analytics";
import { getManilaNowInfo } from "@/lib/manila-time";
import { AchievementsClient, type GoalRecord } from "@/components/AchievementsClient";

export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();
  const manila = getManilaNowInfo();

  const [
    { data: sessions },
    { data: dayStatuses },
    { data: topicProgress },
    { data: quizAttempts },
    { data: examAttempts },
    { data: flashcardReviews },
    { data: goals },
  ] = await Promise.all([
    supabase.from("study_sessions").select("active_seconds, ended_at, category_slug").eq("user_id", ctx.userId),
    supabase.from("study_day_statuses").select("scheduled_date, status").eq("user_id", ctx.userId),
    supabase.from("topic_progress").select("category_slug, topic_slug, status, mastery_score").eq("user_id", ctx.userId),
    supabase.from("quiz_attempts").select("category_slug, total_questions, correct_count, score_percent, duration_seconds, created_at, mode").eq("user_id", ctx.userId),
    supabase.from("exam_attempts").select("id, overall_percent, total_questions, total_correct, status, completed_at").eq("user_id", ctx.userId),
    supabase.from("flashcard_reviews").select("reviewed_at, rating").eq("user_id", ctx.userId),
    supabase.from("user_goals").select("id, title, target_value, current_value, unit, completed").eq("user_id", ctx.userId).order("created_at", { ascending: false }),
  ]);

  const m = computeDashboardMetrics(
    {
      sessions: sessions ?? [],
      dayStatuses: dayStatuses ?? [],
      topicProgress: topicProgress ?? [],
      quizAttempts: quizAttempts ?? [],
      examAttempts: examAttempts ?? [],
      flashcardReviews: flashcardReviews ?? [],
    },
    manila.dateKey
  );

  const milestones = [
    {
      key: "first_session",
      title: "First Study Session",
      description: "Save your first active study timer session.",
      unlocked: m.sessionCount >= 1,
    },
    {
      key: "first_topic",
      title: "First Topic Completed",
      description: "Mark your first curriculum topic as mastered.",
      unlocked: m.topicsCompleted >= 1,
    },
    {
      key: "ten_hours",
      title: "10 Hours Studied",
      description: "Accumulate 600 tracked active study minutes.",
      unlocked: m.totalTrackedMinutes >= 600,
    },
    {
      key: "hundred_questions",
      title: "100 Questions Answered",
      description: "Answer at least 100 quiz or mock exam questions.",
      unlocked: m.questionsAnswered >= 100,
    },
    {
      key: "seven_day_streak",
      title: "Seven-Day Streak",
      description: "Maintain study activity for 7 consecutive Manila days.",
      unlocked: m.studyStreakDays >= 7,
    },
    {
      key: "first_mock",
      title: "First Mock Exam",
      description: "Complete a full 5- or 6-section timed simulation.",
      unlocked: (examAttempts ?? []).some((e) => e.status === "completed"),
    },
  ];

  return (
    <AchievementsClient
      userId={ctx.userId}
      milestones={milestones}
      initialGoals={(goals ?? []) as GoalRecord[]}
    />
  );
}
