import { requireAuthenticatedContext } from "@/lib/auth-user";
import { RESOURCE_LIBRARY } from "@/lib/curriculum/data";
import { ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  await requireAuthenticatedContext();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-secondary)]">
          Verified Portals &amp; External Practice
        </p>
        <h1 className="text-2xl font-bold">Resource Library</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Official Cavite State University admission links and vetted free cognitive aptitude practice platforms from the Master Intelligence Guide.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {RESOURCE_LIBRARY.map((res) => (
          <div key={res.id} className="surface-card p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="rounded bg-[var(--bg-tint)] px-2 py-0.5 font-semibold text-[var(--brand-primary)]">
                  {res.sourceTag === "official_cvsu" ? "Official CvSU" : "Study Guide Resource"}
                </span>
                <span className="text-[var(--text-muted)]">{res.format}</span>
              </div>
              <h2 className="text-base font-bold">{res.name}</h2>
              <p className="text-xs font-medium text-[var(--brand-secondary)]">
                Target: {res.targetSubtests}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">{res.description}</p>
            </div>
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <span>Open Resource</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
