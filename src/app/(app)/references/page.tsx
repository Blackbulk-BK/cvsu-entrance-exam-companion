import Link from "next/link";
import { requireAuthenticatedContext } from "@/lib/auth-user";
import {
  CURRICULUM_CATEGORIES,
  RESOURCE_LIBRARY,
  STUDY_PHASES,
  STUDY_PLAN_DAYS,
  type CategorySlug,
} from "@/lib/curriculum/data";
import { CATEGORY_THEMES } from "@/lib/gamification";
import { DomainVectorBadge } from "@/components/VectorIllustrations";
import { ExternalLink, Play } from "lucide-react";

const CATEGORY_TO_RESOURCES: Record<CategorySlug, string[]> = {
  numerical: ["res-khan", "res-indiabix", "res-aptitude-test", "res-collegereview"],
  verbal: ["res-collegereview", "res-aptitude-test"],
  abstract: ["res-123test", "res-aptitude-test"],
  spatial: ["res-123test", "res-aptitude-test"],
  mechanical: ["res-assessmentday", "res-aptitude-test"],
  clerical: ["res-aptitude-test"],
  science: ["res-khan", "res-collegereview"],
};

export default async function DailyReferencesPage() {
  await requireAuthenticatedContext();

  return (
    <div className="space-y-6 animate-page-enter">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          Topic Origins &amp; Verified Online Sources
        </p>
        <h1 className="text-2xl font-extrabold">Daily Topic References (Day 1 – Day 31)</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          See the exact online study references behind every day&apos;s topic in the 31-day plan (researched by Henrich G. Angeles), plus official CvSU portals.
        </p>
      </div>

      {/* Official CvSU Banner */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3 border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30">
        <div>
          <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
            Official University Portals
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Always verify application schedules, permits, and results directly on CvSU&apos;s official site.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {RESOURCE_LIBRARY.filter((r) => r.category === "official").map((r) => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
            >
              <span>{r.name}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Per-Phase & Per-Day Reference List */}
      <div className="space-y-5">
        {STUDY_PHASES.map((phase) => {
          const days = STUDY_PLAN_DAYS.filter((d) => d.phaseId === phase.id);
          return (
            <section key={phase.id} className="surface-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-extrabold text-[var(--brand-primary)]">{phase.title}</h2>
                <p className="text-xs text-[var(--text-muted)]">{phase.dateRangeLabel}</p>
              </div>

              <div className="space-y-3">
                {days.map((day) => {
                  const resIds = new Set<string>();
                  day.categorySlugs.forEach((slug) => {
                    (CATEGORY_TO_RESOURCES[slug] ?? []).forEach((id) => resIds.add(id));
                  });
                  if (resIds.size === 0) resIds.add("res-cvsu-portal");
                  const matchedResources = RESOURCE_LIBRARY.filter((r) => resIds.has(r.id));
                  const primarySlug = day.categorySlugs[0];
                  const theme = primarySlug ? CATEGORY_THEMES[primarySlug] : null;

                  return (
                    <div
                      key={day.date}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {primarySlug && <DomainVectorBadge slug={primarySlug} className="h-7 w-7 shrink-0" />}
                          <div>
                            <p className="text-xs font-bold text-[var(--text-muted)]">
                              Day {day.dayNumber} • {day.date}
                              {theme && (
                                <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${theme.bgSoftClass} ${theme.textClass}`}>
                                  {theme.badgeLabel}
                                </span>
                              )}
                            </p>
                            <h3 className="text-sm font-extrabold">{day.title}</h3>
                          </div>
                        </div>

                        <Link
                          href={`/calendar?date=${day.date}&autostart=1`}
                          className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs"
                        >
                          <Play className="h-3 w-3" />
                          <span>Study Day</span>
                        </Link>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {day.categorySlugs.map((slug) => {
                          const cat = CURRICULUM_CATEGORIES.find((c) => c.slug === slug);
                          return (
                            <span
                              key={slug}
                              className="rounded bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                            >
                              Domain: {cat?.shortTitle ?? slug}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {matchedResources.map((res) => (
                          <a
                            key={res.id}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            <span>{res.name}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
