import Link from "next/link";
import { COHORT_AUDIT_FINDINGS, EXAM_DAY_TACTICS } from "@/lib/curriculum/data";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10">
      <main className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
              CvSU–Indang Main Campus Preparation
            </p>
            <h1 className="text-3xl font-bold">About CvSU Entrance Exam Companion</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Planned by Henrich G. Angeles</p>
          </div>
          <Link href="/dashboard" className="btn-secondary px-3 py-1.5 text-sm">
            Back to Dashboard
          </Link>
        </div>

        <section className="surface-card p-6 space-y-3">
          <h2 className="text-lg font-semibold">Source Transparency &amp; Evidence Policy</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            This platform distinguishes strictly among four information tiers so neither learner confuses community-reported patterns with official university guarantees:
          </p>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            <li className="rounded border border-[var(--border-subtle)] p-3">
              <strong className="text-[var(--brand-primary)]">1. Study Guide Content</strong>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Topics, mental math strategies, and the 31-day curriculum from the Master Intelligence Guide.
              </p>
            </li>
            <li className="rounded border border-[var(--border-subtle)] p-3">
              <strong className="text-[var(--brand-primary)]">2. Official CvSU Sources</strong>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Verify current admission dates, permits, and documentary requirements at admission.cvsu.edu.ph.
              </p>
            </li>
            <li className="rounded border border-[var(--border-subtle)] p-3">
              <strong className="text-[var(--brand-primary)]">3. AI-Generated Materials</strong>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Practice questions, summaries, and slides produced via Groq/Gemini are always labeled AI-generated—never official CvSU items.
              </p>
            </li>
            <li className="rounded border border-[var(--border-subtle)] p-3">
              <strong className="text-[var(--brand-primary)]">4. Examinee-Reported Patterns</strong>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Multi-cohort accounts of the 5-minute-per-subtest speed format; booklet variations may occur.
              </p>
            </li>
          </ul>
        </section>

        <section className="surface-card p-6 space-y-3">
          <h2 className="text-lg font-semibold">Multi-Batch Empirical Audit (2018–2026)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Cohort</th>
                  <th className="py-2 pr-3 font-semibold">Subtests</th>
                  <th className="py-2 pr-3 font-semibold">Timing</th>
                  <th className="py-2 font-semibold">Key Insights</th>
                </tr>
              </thead>
              <tbody>
                {COHORT_AUDIT_FINDINGS.map((row) => (
                  <tr key={row.cohort} className="border-b border-[var(--border-subtle)] align-top">
                    <td className="py-2.5 pr-3 font-medium">{row.cohort}</td>
                    <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{row.subtestStructure}</td>
                    <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{row.timingAndDensity}</td>
                    <td className="py-2.5 text-[var(--text-secondary)]">{row.keyInsights}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-card p-6 space-y-3">
          <h2 className="text-lg font-semibold">Exam-Day Tactics</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {EXAM_DAY_TACTICS.map((t) => (
              <div key={t.title} className="rounded border border-[var(--border-subtle)] p-3.5">
                <h3 className="text-sm font-semibold text-[var(--brand-primary)]">{t.title}</h3>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{t.details}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
