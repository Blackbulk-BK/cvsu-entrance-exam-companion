import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/auth-user";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/analytics";
import { CATEGORY_THEMES, computeXpSummary } from "@/lib/gamification";
import { getDayByDate, STUDY_PLAN_DAYS } from "@/lib/curriculum/data";
import { APP_TIMEZONE, formatReadableDate, getManilaNowInfo } from "@/lib/manila-time";
import { CoachMascotVector, DomainVectorBadge } from "@/components/VectorIllustrations";
import {
  Clock,
  CheckCircle2,
  Flame,
  Target,
  Sparkles,
  Users,
  ArrowRight,
  Play,
  Bot,
  Trophy,
} from "lucide-react";

export default async function DashboardPage() {
  const ctx = await requireAuthenticatedContext();
  if (ctx.role === "admin") {
    redirect("/admin");
  }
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
    { data: userGoals },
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
    supabase
      .from("user_goals")
      .select("id, title, target_value, current_value, unit, completed")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(4),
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

  const completedDaysCount = (dayStatuses ?? []).filter((d) => d.status === "completed").length;
  const xp = computeXpSummary({
    trackedMinutes: metrics.totalTrackedMinutes,
    questionsAnswered: metrics.questionsAnswered,
    completedDays: completedDaysCount,
    flashcardsReviewed: metrics.flashcardsReviewed,
  });

  const todaysPlan = getDayByDate(manila.dateKey);
  const completedDates = new Set(
    (dayStatuses ?? []).filter((d) => d.status === "completed").map((d) => d.scheduled_date)
  );
  const upcomingDays = STUDY_PLAN_DAYS.filter(
    (d) => d.date >= manila.dateKey && !completedDates.has(d.date)
  ).slice(0, 3);
  const nextStudyDay = upcomingDays[0] ?? STUDY_PLAN_DAYS[0];
  const activeDayToLaunch = todaysPlan ?? nextStudyDay;

  const maxMinutes = Math.max(30, ...metrics.dailyDurationLast7.map((d) => d.minutes));

  return (
    <div className="space-y-6">
      {/* Gamified Hero Banner with Coach Pip & XP Bar */}
      <section className="surface-card p-5 bg-gradient-to-br from-emerald-50/90 via-white to-blue-50/80 dark:from-emerald-950/50 dark:via-slate-900 dark:to-blue-950/40">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <CoachMascotVector className="h-16 w-16 shrink-0" />
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {APP_TIMEZONE} • {formatReadableDate(manila.dateKey)} • {manila.timeLabel}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold">
                Hey {ctx.displayName}! Ready to level up?
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                  Level {xp.level} • {xp.rankTitle}
                </span>
                <span className="font-semibold text-[var(--text-secondary)]">
                  {xp.totalXp} XP ({xp.xpIntoLevel}/{xp.xpForNextLevel} to Lv {xp.level + 1})
                </span>
              </div>
              <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-[var(--bg-muted)]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-blue-500 to-violet-500 transition-all"
                  style={{ width: `${Math.max(4, xp.progressPct)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/calendar?date=${activeDayToLaunch.date}&autostart=1`}
              className="btn-primary flex items-center gap-1.5 px-4 py-2.5 text-sm"
            >
              <Play className="h-4 w-4" />
              <span>Start Day {activeDayToLaunch.dayNumber}</span>
            </Link>
            <Link
              href="/coach"
              className="btn-secondary flex items-center gap-1.5 px-3.5 py-2.5 text-sm border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300"
            >
              <Bot className="h-4 w-4" />
              <span>Ask Hairo</span>
            </Link>
            <Link
              href="/mock-exam"
              className="btn-secondary px-3.5 py-2.5 text-sm border-orange-300 text-orange-700 dark:border-orange-700 dark:text-orange-300"
            >
              5-Min Mock
            </Link>
          </div>
        </div>
      </section>

      {/* Colorful Learning Overview Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Study Time"
          value={`${Math.floor(metrics.totalTrackedMinutes / 60)}h ${metrics.totalTrackedMinutes % 60}m`}
          sub={`${metrics.sessionCount} session${metrics.sessionCount === 1 ? "" : "s"}`}
          accentClass="border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20"
          icon={<Clock className="h-4 w-4 text-emerald-600" />}
        />
        <StatCard
          label="Topics Done"
          value={`${metrics.topicsCompleted} / ${metrics.topicsTotal}`}
          sub={`${metrics.topicsTotal - metrics.topicsCompleted} left`}
          accentClass="border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20"
          icon={<CheckCircle2 className="h-4 w-4 text-blue-600" />}
        />
        <StatCard
          label="Accuracy"
          value={metrics.overallAccuracyPct !== null ? `${metrics.overallAccuracyPct}%` : "No runs"}
          sub={`${metrics.questionsAnswered} answered`}
          accentClass="border-violet-300 bg-violet-50/50 dark:border-violet-800 dark:bg-violet-950/20"
          icon={<Target className="h-4 w-4 text-violet-600" />}
        />
        <StatCard
          label="Flashcards"
          value={String(metrics.flashcardsReviewed)}
          sub={
            metrics.averageQuizScorePct !== null
              ? `Avg quiz: ${metrics.averageQuizScorePct}%`
              : "Avg quiz: —"
          }
          accentClass="border-teal-300 bg-teal-50/50 dark:border-teal-800 dark:bg-teal-950/20"
          icon={<Sparkles className="h-4 w-4 text-teal-600" />}
        />
        <StatCard
          label="Study Streak"
          value={`${metrics.studyStreakDays} day${metrics.studyStreakDays === 1 ? "" : "s"}`}
          sub={`Plan: ${metrics.curriculumCompletionPct}%`}
          accentClass="border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/20"
          icon={<Flame className="h-4 w-4 text-amber-500" />}
        />
      </section>

      {/* Today's Focus + My Goals */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface-card p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">
              {todaysPlan ? `Today's Study Plan (Day ${todaysPlan.dayNumber})` : "Next Scheduled Activity"}
            </h2>
            <Link href="/study-plan" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              Full 31-day plan →
            </Link>
          </div>

          <div className="space-y-2.5">
            <p className="text-lg font-extrabold text-[var(--brand-primary)]">
              {activeDayToLaunch.title}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Day {activeDayToLaunch.dayNumber} ({formatReadableDate(activeDayToLaunch.date)}) • Recommended: {activeDayToLaunch.recommendedMinutes} minutes
            </p>
            <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1">
              {activeDayToLaunch.objectives.map((obj) => (
                <li key={obj}>{obj}</li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap gap-2">
              <Link
                href={`/calendar?date=${activeDayToLaunch.date}&autostart=1`}
                className="btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start Studying Now</span>
              </Link>
              <Link href="/timer" className="btn-secondary px-3 py-2 text-xs">
                Study Timer
              </Link>
              <Link href="/quizzes" className="btn-secondary px-3 py-2 text-xs">
                Quick Quiz
              </Link>
            </div>
          </div>
        </div>

        {/* Goals Widget */}
        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>My Goals</span>
            </h2>
            <Link href="/achievements" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              Manage →
            </Link>
          </div>

          {(userGoals ?? []).length === 0 ? (
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p>Set a quick daily or weekly target to track your momentum!</p>
              <Link href="/achievements" className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs">
                <span>Add a Goal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-2">
              {(userGoals ?? []).map((g) => {
                const pct = Math.min(
                  100,
                  Math.round((Number(g.current_value) / Math.max(1, Number(g.target_value))) * 100)
                );
                return (
                  <li key={g.id} className="rounded-lg border border-[var(--border-subtle)] p-2.5 text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className={g.completed ? "line-through text-[var(--text-muted)]" : ""}>
                        {g.title}
                      </span>
                      <span className="text-blue-600 dark:text-blue-400">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                      <div className="h-full bg-blue-500" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-2 text-xs">
            <span className="font-semibold">Readiness: </span>
            {metrics.readiness.hasSufficientData ? (
              <strong className="text-[var(--brand-primary)]">{metrics.readiness.score}%</strong>
            ) : (
              <span className="text-[var(--text-muted)]">Complete 1 session + 10 Qs</span>
            )}
          </div>
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Study Duration (Last 7 Days, Manila)</h2>
            <Link href="/reports" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              Clear Report →
            </Link>
          </div>
          <div className="flex h-36 items-end gap-2 pt-2">
            {metrics.dailyDurationLast7.map((d) => {
              const pct = Math.max(6, Math.round((d.minutes / maxMinutes) * 100));
              return (
                <div key={d.dateKey} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">{d.minutes}m</span>
                  <div className="flex h-24 w-full items-end rounded-lg bg-[var(--bg-muted)] p-0.5">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-emerald-600 to-blue-500 transition-all"
                      style={{ height: `${d.minutes === 0 ? 6 : pct}%`, opacity: d.minutes === 0 ? 0.25 : 1 }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{d.dateKey.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-extrabold">Accuracy by Exam Category</h2>
          <div className="space-y-2.5">
            {metrics.categoryBreakdown.map((cat) => {
              const theme = CATEGORY_THEMES[cat.slug];
              return (
                <div key={cat.slug} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold">
                      <DomainVectorBadge slug={cat.slug} className="h-5 w-5" />
                      <span>{cat.title}</span>
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {cat.accuracyPct !== null ? `${cat.accuracyPct}% (${cat.attempts} runs)` : "No attempts"}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${cat.accuracyPct ?? 0}%`,
                        backgroundColor: theme.accentHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recommendations + Partner Overview */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-2">
          <h2 className="text-base font-extrabold">Personalized Recommendations</h2>
          {metrics.weakestCategory && metrics.questionsAnswered >= 5 ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30 p-3 text-sm space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Data-driven recommendation
              </p>
              <p className="text-[var(--text-secondary)]">
                Your recorded attempts currently show the lowest accuracy in{" "}
                <strong>{metrics.weakestCategory}</strong>. Try a quick Audio Overview and a 5-minute drill!
              </p>
              <Link href="/coach" className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
                Ask Hairo for targeted drills →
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
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Users className="h-4 w-4 text-violet-600" />
              <span>Partner Overview</span>
            </h2>
            <Link href="/shared" className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline">
              Shared Space →
            </Link>
          </div>
          {partnerProfile ? (
            <div className="text-sm text-[var(--text-secondary)] space-y-1">
              <p>
                Study partner: <strong>{partnerProfile.display_name}</strong>
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {!partnerProfile.share_progress_with_partner &&
                !partnerProfile.share_streak_with_partner &&
                !partnerProfile.share_hours_with_partner
                  ? `${partnerProfile.display_name} keeps individual progress metrics private. Shared notes, decks, and encouragement appear in Shared Study Space.`
                  : "Sharing enabled for selected partner metrics."}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Visit Shared Study Space to send study invites or encouragement messages.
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
  accentClass,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accentClass: string;
}) {
  return (
    <div className={`surface-card p-4 space-y-1 ${accentClass}`}>
      <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
        <span>{label}</span>
        {icon}
      </div>
      <p className="text-xl font-extrabold text-[var(--text-primary)]">{value}</p>
      <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
    </div>
  );
}
