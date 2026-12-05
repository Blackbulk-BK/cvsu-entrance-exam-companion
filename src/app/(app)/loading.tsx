export default function AppLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="surface-card h-28 w-full bg-[var(--bg-muted)]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="surface-card h-24 bg-[var(--bg-muted)]" />
        <div className="surface-card h-24 bg-[var(--bg-muted)]" />
        <div className="surface-card h-24 bg-[var(--bg-muted)]" />
        <div className="surface-card h-24 bg-[var(--bg-muted)]" />
        <div className="surface-card h-24 bg-[var(--bg-muted)] hidden lg:block" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card h-56 bg-[var(--bg-muted)]" />
        <div className="surface-card h-56 bg-[var(--bg-muted)]" />
      </div>
    </div>
  );
}
