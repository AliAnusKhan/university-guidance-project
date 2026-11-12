import { cn } from "@/lib/utils";

/** Label, big number, one line of context. Used inside <StatGroup>. */
export function Stat({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="bg-card px-4 py-4 sm:px-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{value}</dd>
      {note && <dd className="mt-1 truncate text-xs text-muted-foreground">{note}</dd>}
    </div>
  );
}

/** Joined cells separated by 1px hairlines (gap-px over a border-coloured background). */
export function StatGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4",
        className
      )}
    >
      {children}
    </dl>
  );
}
