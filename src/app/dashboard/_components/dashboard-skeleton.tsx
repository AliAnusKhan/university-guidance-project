export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-6 space-y-2">
        <div className="h-6 w-32 animate-pulse rounded-sm bg-muted" />
        <div className="h-4 w-56 animate-pulse rounded-sm bg-muted" />
      </div>
      <div className="h-[104px] animate-pulse rounded-lg border bg-card" />
      <div className="mt-8 h-80 animate-pulse rounded-lg border bg-card" />
    </div>
  );
}
