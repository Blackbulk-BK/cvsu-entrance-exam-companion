import Link from "next/link";

export default function SetupRequiredPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <main className="surface-card w-full max-w-2xl p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
            Environment Configuration Required
          </p>
          <h1 className="mt-1 text-2xl font-bold">Connect Supabase to Activate Accounts &amp; Persistence</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            The application shell is ready, but <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are currently placeholders.
          </p>
        </div>

        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--text-secondary)]">
          <li>Create or select a Supabase PostgreSQL project and obtain its Project URL, Anon Key, and Service Role Key.</li>
          <li>
            Run the SQL migrations in <code>supabase/migrations/001_initial_schema.sql</code> and{" "}
            <code>002_seed_curriculum.sql</code> (or run <code>node scripts/setup-supabase.mjs</code>).
          </li>
          <li>
            Add the keys to <code>.env.local</code> (or Vercel Project Environment Variables).
          </li>
          <li>
            Provision Chen and Yoni securely via <code>node scripts/provision-users.mjs</code>.
          </li>
        </ol>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-sm">
          <Link href="/about" className="text-[var(--brand-primary)] font-medium hover:underline">
            View Curriculum Guide &amp; Research Audit
          </Link>
          <span className="text-xs text-[var(--text-muted)]">Planned by Henrich G. Angeles</span>
        </div>
      </main>
    </div>
  );
}
