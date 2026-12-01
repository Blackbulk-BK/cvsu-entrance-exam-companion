import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/analytics";
import { APP_TIMEZONE, getManilaNowInfo } from "@/lib/manila-time";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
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
  ] = await Promise.all([
    supabase
      .from("study_sessions")
      .select("active_seconds, ended_at, category_slug")
      .eq("user_id", ctx.userId),
    supabase
      .from("study_day_statuses")
      .select("scheduled_date, status")
      .eq("user_id", ctx.userId),
    supabase
      .from("topic_progress")
      .select("category_slug, topic_slug, status, mastery_score")
      .eq("user_id", ctx.userId),
    supabase
      .from("quiz_attempts")
      .select("category_slug, total_questions, correct_count, score_percent, duration_seconds, created_at, mode")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("exam_attempts")
      .select("id, overall_percent, total_questions, total_correct, status, completed_at")
      .eq("user_id", ctx.userId)
      .order("started_at", { ascending: false }),
    supabase
      .from("flashcard_reviews")
      .select("reviewed_at, rating")
      .eq("user_id", ctx.userId),
  ]);

  const metrics = computeDashboardMetrics(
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Timezone: {APP_TIMEZONE} • As of {manila.dateKey}
          </p>
          <h1 className="text-2xl font-bold">Performance Reports &amp; Analytics</h1>
        </div>
        <div className="no-print flex gap-2">
          <a href="/api/reports/export?period=overall" className="btn-secondary px-3 py-1.5 text-xs">
            Export CSV
          </a>
          <PrintButton />
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="surface-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Total Preparation Time</p>
          <p className="text-2xl font-bold">{metrics.totalTrackedMinutes} mins</p>
          <p className="text-xs text-[var(--text-secondary)]">{metrics.sessionCount} logged sessions</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Curriculum Coverage</p>
          <p className="text-2xl font-bold">{metrics.curriculumCompletionPct}%</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {metrics.topicsCompleted} / {metrics.topicsTotal} topics mastered
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Overall Accuracy</p>
          <p className="text-2xl font-bold">
            {metrics.overallAccuracyPct !== null ? `${metrics.overallAccuracyPct}%` : "—"}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">{metrics.questionsAnswered} questions answered</p>
        </div>
      </section>

      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Category Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2 pr-4">Domain</th>
                <th className="py-2 pr-4">Quiz Attempts</th>
                <th className="py-2 pr-4">Accuracy</th>
                <th className="py-2">Study Minutes</th>
              </tr>
            </thead>
            <tbody>
              {metrics.categoryBreakdown.map((c) => (
                <tr key={c.slug} className="border-b border-[var(--border-subtle)]">
                  <td className="py-2 pr-4 font-medium">{c.title}</td>
                  <td className="py-2 pr-4">{c.attempts}</td>
                  <td className="py-2 pr-4">{c.accuracyPct !== null ? `${c.accuracyPct}%` : "—"}</td>
                  <td className="py-2">{c.studyMinutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Mock Examination History</h2>
        {(examAttempts ?? []).length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No completed mock examinations recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {(examAttempts ?? []).map((e) => (
              <li key={e.id} className="flex justify-between rounded border border-[var(--border-subtle)] p-2.5">
                <span>
                  Mock ({e.status}) • {e.total_correct}/{e.total_questions} correct
                </span>
                <span className="font-bold text-[var(--brand-primary)]">{e.overall_percent}%</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
