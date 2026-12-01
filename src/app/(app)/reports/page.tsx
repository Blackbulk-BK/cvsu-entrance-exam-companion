import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/analytics";
import { addDaysToDateKey, APP_TIMEZONE, getManilaNowInfo, toDateKeyInTimezone } from "@/lib/manila-time";
import { PrintButton } from "@/components/PrintButton";

export default async function ReportsPage() {
  const ctx = await requireAuthenticatedContext();
  const supabase = await createServerSupabaseClient();
  const manila = getManilaNowInfo();
  const weekStartKey = addDaysToDateKey(manila.dateKey, -6);

  const [
    { data: sessions },
    { data: dayStatuses },
    { data: topicProgress },
    { data: quizAttempts },
    { data: examAttempts },
    { data: flashcardReviews },
    { data: savedLearnings },
    { data: reflections },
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
      .select("id, config_type, overall_percent, total_questions, total_correct, status, completed_at")
      .eq("user_id", ctx.userId)
      .order("started_at", { ascending: false }),
    supabase
      .from("flashcard_reviews")
      .select("reviewed_at, rating")
      .eq("user_id", ctx.userId),
    supabase
      .from("saved_learnings")
      .select("id, title, saved_date")
      .eq("user_id", ctx.userId),
    supabase
      .from("learning_reflections")
      .select("id, created_at")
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

  // Daily (Today in Manila)
  const todayMinutes = Math.round(
    (sessions ?? [])
      .filter((s) => toDateKeyInTimezone(new Date(s.ended_at), APP_TIMEZONE) === manila.dateKey)
      .reduce((a, s) => a + (s.active_seconds ?? 0), 0) / 60
  );
  const todayQuizzes = (quizAttempts ?? []).filter(
    (q) => toDateKeyInTimezone(new Date(q.created_at), APP_TIMEZONE) === manila.dateKey
  );
  const todayQuestions = todayQuizzes.reduce((a, q) => a + q.total_questions, 0);
  const todayCorrect = todayQuizzes.reduce((a, q) => a + q.correct_count, 0);

  // Weekly (Last 7 days in Manila)
  const weekMinutes = metrics.dailyDurationLast7.reduce((a, d) => a + d.minutes, 0);
  const weekQuizzes = (quizAttempts ?? []).filter(
    (q) => toDateKeyInTimezone(new Date(q.created_at), APP_TIMEZONE) >= weekStartKey
  );
  const weekQuestions = weekQuizzes.reduce((a, q) => a + q.total_questions, 0);
  const weekCorrect = weekQuizzes.reduce((a, q) => a + q.correct_count, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Timezone: {APP_TIMEZONE} • Report Date: {manila.dateKey}
          </p>
          <h1 className="text-2xl font-bold">Clear Performance Report ({ctx.displayName})</h1>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <a href="/api/reports/export?period=overall" className="btn-secondary px-3 py-1.5 text-xs">
            Export CSV
          </a>
          <PrintButton />
        </div>
      </div>

      {/* Clear Plain-Language Executive Summary */}
      <section className="surface-card border-[var(--brand-primary)] bg-[var(--bg-tint)] p-5 space-y-2">
        <h2 className="text-base font-bold text-[var(--brand-primary)]">Executive Study Summary</h2>
        <p className="text-sm text-[var(--text-primary)]">
          {metrics.questionsAnswered === 0 && metrics.sessionCount === 0
            ? "No study sessions or quiz attempts have been recorded yet. Start any date in the 31-Day Calendar or take a quick practice quiz to populate your Daily, Weekly, and Overall metrics."
            : `You have logged ${metrics.totalTrackedMinutes} active study minutes across ${metrics.sessionCount} session(s), answered ${metrics.questionsAnswered} questions with ${metrics.overallAccuracyPct ?? 0}% overall accuracy, and completed ${metrics.topicsCompleted} of ${metrics.topicsTotal} topics. ${
                metrics.strongestCategory ? `Strongest domain: ${metrics.strongestCategory}. ` : ""
              }${metrics.weakestCategory ? `Next priority focus: ${metrics.weakestCategory}.` : ""}`}
        </p>
      </section>

      {/* Daily / Weekly / Overall Comparison */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="surface-card p-5 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Daily ({manila.dateKey})
          </p>
          <p className="text-2xl font-bold">{todayMinutes} min</p>
          <ul className="text-xs text-[var(--text-secondary)] space-y-1">
            <li>Questions answered: {todayQuestions}</li>
            <li>
              Today&apos;s accuracy:{" "}
              {todayQuestions > 0 ? `${((todayCorrect / todayQuestions) * 100).toFixed(1)}%` : "—"}
            </li>
            <li>
              Saved learnings today:{" "}
              {(savedLearnings ?? []).filter((l) => l.saved_date === manila.dateKey).length}
            </li>
          </ul>
        </div>

        <div className="surface-card p-5 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Weekly ({weekStartKey} – {manila.dateKey})
          </p>
          <p className="text-2xl font-bold">{weekMinutes} min</p>
          <ul className="text-xs text-[var(--text-secondary)] space-y-1">
            <li>Questions answered: {weekQuestions}</li>
            <li>
              Weekly accuracy:{" "}
              {weekQuestions > 0 ? `${((weekCorrect / weekQuestions) * 100).toFixed(1)}%` : "—"}
            </li>
            <li>Current study streak: {metrics.studyStreakDays} day(s)</li>
          </ul>
        </div>

        <div className="surface-card p-5 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            Overall Cycle Summary
          </p>
          <p className="text-2xl font-bold">{metrics.curriculumCompletionPct}% plan</p>
          <ul className="text-xs text-[var(--text-secondary)] space-y-1">
            <li>Total tracked time: {metrics.totalTrackedMinutes} min</li>
            <li>Flashcards reviewed: {metrics.flashcardsReviewed}</li>
            <li>
              Saved learnings: {(savedLearnings ?? []).length} • Reflections: {(reflections ?? []).length}
            </li>
          </ul>
        </div>
      </section>

      {/* Domain Accuracy Table */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Category Accuracy &amp; Study Time</h2>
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

      {/* Mock Exam History */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Mock Examination History</h2>
        {(examAttempts ?? []).length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No completed mock examinations recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {(examAttempts ?? []).map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-2 rounded border border-[var(--border-subtle)] p-2.5">
                <span>
                  {e.config_type.replace("_", " ")} ({e.status}) • {e.total_correct}/{e.total_questions} correct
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
