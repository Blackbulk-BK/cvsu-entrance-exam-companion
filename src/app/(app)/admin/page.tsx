import { requireAdminContext } from "@/lib/auth-user";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  AdminClient,
  type PendingRequestItem,
  type UserStatItem,
} from "@/components/AdminClient";

export default async function AdminPage() {
  await requireAdminContext();
  const admin = createAdminSupabaseClient();

  const [
    { data: pending },
    { data: profiles },
    { data: sessions },
    { data: quizzes },
    { data: days },
    { data: topics },
  ] = await Promise.all([
    admin
      .from("account_requests")
      .select("id, requested_name, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    admin.from("profiles").select("id, username, role, has_seen_onboarding").order("username"),
    admin.from("study_sessions").select("user_id, active_seconds"),
    admin.from("quiz_attempts").select("user_id, total_questions, correct_count"),
    admin.from("study_day_statuses").select("user_id, status"),
    admin.from("topic_progress").select("user_id, status"),
  ]);

  const userStats: UserStatItem[] = (profiles ?? []).map((p) => {
    const uSessions = (sessions ?? []).filter((s) => s.user_id === p.id);
    const uQuizzes = (quizzes ?? []).filter((q) => q.user_id === p.id);
    const uDays = (days ?? []).filter((d) => d.user_id === p.id && d.status === "completed");
    const uTopics = (topics ?? []).filter((t) => t.user_id === p.id && t.status === "mastered");

    const studyMinutes = Math.round(
      uSessions.reduce((a, s) => a + (s.active_seconds ?? 0), 0) / 60
    );
    const questionsAnswered = uQuizzes.reduce((a, q) => a + (q.total_questions ?? 0), 0);
    const totalCorrect = uQuizzes.reduce((a, q) => a + (q.correct_count ?? 0), 0);

    return {
      id: p.id,
      username: p.username,
      role: p.role ?? "student",
      studyMinutes,
      sessionCount: uSessions.length,
      questionsAnswered,
      accuracyPct:
        questionsAnswered > 0 ? Number(((totalCorrect / questionsAnswered) * 100).toFixed(1)) : null,
      completedDays: uDays.length,
      masteredTopics: uTopics.length,
      hasSeenOnboarding: Boolean(p.has_seen_onboarding),
    };
  });

  return (
    <AdminClient
      initialPending={(pending ?? []) as PendingRequestItem[]}
      userStats={userStats}
    />
  );
}
