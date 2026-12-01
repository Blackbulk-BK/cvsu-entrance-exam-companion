import Link from "next/link";
import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/analytics";
import { getDayByDate, STUDY_PLAN_DAYS } from "@/lib/curriculum/data";
import { APP_TIMEZONE, formatReadableDate, getManilaNowInfo } from "@/lib/manila-time";
import { Clock, CheckCircle2, Flame, Target, Sparkles, Users, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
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
    { data: partnerProfile },
  ] = await Promise.all([
    supabase
      .from("study_sessions")
      .select("active_seconds, ended_at, category_slug")
      .eq("user_id", ctx.userId)
      .order("ended_at", { ascending: false }),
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
    supabase
      .from("profiles")
      .select("id, username, display_name, share_progress_with_partner, share_streak_with_partner, share_hours_with_partner")
      .neq("id", ctx.userId)
      .limit(1)
      .maybeSingle(),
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

  const todaysPlan = getDayByDate(manila.dateKey);
  const completedDates = new Set(
    (dayStatuses ?? []).filter((d) => d.status === "completed").map((d) => d.scheduled_date)
  );
  const upcomingDays = STUDY_PLAN_DAYS.filter(
    (d) => d.date >= manila.dateKey && !completedDates.has(d.date)
  ).slice(0, 3);
  const nextStudyDay = upcomingDays[0] ?? STUDY_PLAN_DAYS[0];

  const maxMinutes = Math.max(30, ...metrics.dailyDurationLast7.map((d) => d.minutes));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
            {APP_TIMEZONE} • {formatReadableDate(manila.dateKey)} • {manila.timeLabel}
          </p>
          <h1 className="text-2xl font-bold">Welcome back, {ctx.displayName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/mock-exam" className="btn-primary px-3.5 py-2 text-sm">
            Launch 5-Min Mock Simulator
          </Link>
          <Link href="/quizzes" className="btn-secondary px-3.5 py-2 text-sm">
            Quick Practice Quiz
          </Link>
        </div>
      </div>

      {/* Learning Overview Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Tracked Study Time"
          value={`${Math.floor(metrics.totalTrackedMinutes / 60)}h ${metrics.totalTrackedMinutes % 60}m`}
          sub={`${metrics.sessionCount} session${metrics.sessionCount === 1 ? "" : "s"}`}
          icon={<Clock className="h-4 w-4 text-[var(--brand-primary)]" />}
        />
        <StatCard
          label="Topics Completed"
          value={`${metrics.topicsCompleted} / ${metrics.topicsTotal}`}
          sub={`${metrics.topicsTotal - metrics.topicsCompleted} remaining`}
          icon={<CheckCircle2 className="h-4 w-4 text-[var(--brand-primary)]" />}
        />
        <StatCard
          label="Practice Accuracy"
          value={metrics.overallAccuracyPct !== null ? `${metrics.overallAccuracyPct}%` : "No attempts"}
          sub={`${metrics.questionsAnswered} questions answered`}
          icon={<Target className="h-4 w-4 text-[var(--brand-primary)]" />}
        />
        <StatCard
          label="Flashcards Reviewed"
          value={String(metrics.flashcardsReviewed)}
          sub={
            metrics.averageQuizScorePct !== null
              ? `Avg quiz: ${metrics.averageQuizScorePct}%`
              : "Avg quiz: —"
          }
          icon={<Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />}
        />
        <StatCard
          label="Study Streak"
          value={`${metrics.studyStreakDays} day${metrics.studyStreakDays === 1 ? "" : "s"}`}
          sub={`Plan: ${metrics.curriculumCompletionPct}% complete`}
          icon={<Flame className="h-4 w-4 text-[var(--accent-gold)]" />}
        />
      </section>

      {/* Today's Manila Focus + Readiness */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface-card p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              {todaysPlan ? `Today's Study Entry (Day ${todaysPlan.dayNumber})` : "Next Scheduled Study Activity"}
            </h2>
            <Link href="/calendar" className="text-xs font-medium text-[var(--brand-primary)] hover:underline">
              Open 31-day calendar
            </Link>
          </div>

          {todaysPlan ? (
            <div className="space-y-2">
              <p className="text-lg font-semibold text-[var(--brand-primary)]">{todaysPlan.title}</p>
              <p className="text-xs text-[var(--text-muted)]">
                Recommended duration: {todaysPlan.recommendedMinutes} minutes
              </p>
              <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1">
                {todaysPlan.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link href={`/calendar?date=${todaysPlan.date}`} className="btn-primary px-3 py-1.5 text-xs">
                  Open Today&apos;s Checklist
                </Link>
                <Link href="/timer" className="btn-secondary px-3 py-1.5 text-xs">
                  Start Study Timer
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-[var(--text-secondary)]">
                The 31-day review cycle runs <strong>Dec 5, 2026 – Jan 4, 2027</strong> (Asia/Manila). Next scheduled activity:
              </p>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Day {nextStudyDay.dayNumber} • {formatReadableDate(nextStudyDay.date)}
                </p>
                <p className="font-semibold text-[var(--text-primary)]">{nextStudyDay.title}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{nextStudyDay.actionableDrill}</p>
              </div>
              <Link href="/calendar" className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
                <span>Preview Full Calendar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Study Alignment &amp; Readiness</h2>
          {metrics.readiness.hasSufficientData ? (
            <>
              <div className="text-3xl font-bold text-[var(--brand-primary)]">
                {metrics.readiness.score}%
              </div>
              <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                <div className="flex justify-between">
                  <span>Curriculum Coverage</span>
                  <span>{metrics.readiness.curriculumCoveragePct}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Practice Accuracy</span>
                  <span>{metrics.readiness.practiceAccuracyPct ?? "—"}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Recent Mock Score</span>
                  <span>{metrics.readiness.recentMockPct !== null ? `${metrics.readiness.recentMockPct}%` : "No mock yet"}</span>
                </div>
                <div className="flex justify-between">
                  <span>14-Day Consistency</span>
                  <span>{metrics.readiness.consistencyPct}%</span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Not enough recorded data yet. Complete at least 1 study session and 10 practice questions to calculate your personal readiness indicator.
            </p>
          )}
          <p className="text-[11px] leading-relaxed text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-2">
            {metrics.readiness.explanation}
          </p>
        </div>
      </section>

      {/* Analytics Charts (Pure SVG / CSS from Real Data) */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Study Duration (Last 7 Days, Manila)</h2>
            <Link href="/reports" className="text-xs text-[var(--brand-primary)] hover:underline">
              Full Reports
            </Link>
          </div>
          <div className="flex h-36 items-end gap-2 pt-2">
            {metrics.dailyDurationLast7.map((d) => {
              const pct = Math.max(4, Math.round((d.minutes / maxMinutes) * 100));
              return (
                <div key={d.dateKey} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] text-[var(--text-muted)]">{d.minutes}m</span>
                  <div className="flex h-24 w-full items-end rounded bg-[var(--bg-muted)] p-0.5">
                    <div
                      className="w-full rounded-sm bg-[var(--brand-primary)] transition-all"
                      style={{ height: `${d.minutes === 0 ? 4 : pct}%`, opacity: d.minutes === 0 ? 0.25 : 1 }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{d.dateKey.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Accuracy by Exam Category</h2>
          <div className="space-y-2.5">
            {metrics.categoryBreakdown.map((cat) => (
              <div key={cat.slug} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{cat.title}</span>
                  <span className="text-[var(--text-muted)]">
                    {cat.accuracyPct !== null ? `${cat.accuracyPct}% (${cat.attempts} runs)` : "No attempts yet"}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                  <div
                    className="h-full bg-[var(--brand-secondary)]"
                    style={{ width: `${cat.accuracyPct ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {metrics.strongestCategory && (
            <p className="pt-1 text-xs text-[var(--text-secondary)]">
              Strongest: <strong>{metrics.strongestCategory}</strong> • Focus area:{" "}
              <strong>{metrics.weakestCategory}</strong>
            </p>
          )}
        </div>
      </section>

      {/* Personalized Recommendations + Optional Partner Panel */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-2">
          <h2 className="text-base font-semibold">Personalized Recommendations</h2>
          {metrics.weakestCategory && metrics.questionsAnswered >= 5 ? (
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-sm space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
                Data-driven recommendation
              </p>
              <p className="text-[var(--text-secondary)]">
                Your recorded attempts currently show the lowest accuracy in{" "}
                <strong>{metrics.weakestCategory}</strong>. Review the core strategy guide in Learning Modules and complete a focused 5-minute drill.
              </p>
              <Link href="/coach" className="inline-block text-xs font-medium text-[var(--brand-primary)] hover:underline">
                Ask AI Study Coach for targeted drills →
              </Link>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Complete at least one practice quiz or diagnostic to receive targeted recommendations grounded in your actual performance.
            </p>
          )}
        </div>

        <div className="surface-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Users className="h-4 w-4 text-[var(--brand-primary)]" />
              <span>Partner Overview</span>
            </h2>
            <Link href="/shared" className="text-xs text-[var(--brand-primary)] hover:underline">
              Shared Study Space
            </Link>
          </div>
          {partnerProfile ? (
            <div className="text-sm text-[var(--text-secondary)] space-y-1">
              <p>
                Study partner: <strong>{partnerProfile.display_name}</strong>
              </p>
              {!partnerProfile.share_progress_with_partner &&
              !partnerProfile.share_streak_with_partner &&
              !partnerProfile.share_hours_with_partner ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {partnerProfile.display_name} has kept individual progress metrics private. Explicitly shared notes, decks, goals, and encouragement messages appear in Shared Study Space.
                </p>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Sharing enabled for selected partner metrics. Visit Shared Study Space to collaborate.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Partner account not provisioned yet. Once both Chen and Yoni are provisioned, optional shared metrics appear here.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="surface-card p-4 space-y-1">
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>{label}</span>
        {icon}
      </div>
      <p className="text-xl font-bold text-[var(--text-primary)]">{value}</p>
      <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
    </div>
  );
}
