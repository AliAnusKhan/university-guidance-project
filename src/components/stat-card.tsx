import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { CountUp } from "@/components/count-up";
import { cn } from "@/lib/utils";

export type Trend = { direction: "up" | "down" | "flat"; label: string; positive?: boolean };

const TONES = {
  blue: { icon: "bg-primary/15 text-primary ring-primary/30", line: "via-primary", glow: "hover:shadow-glow" },
  cyan: { icon: "bg-cyber/10 text-cyber ring-cyber/30", line: "via-cyber", glow: "hover:shadow-glow" },
  amber: { icon: "bg-amber-400/10 text-amber-300 ring-amber-400/30", line: "via-amber-400", glow: "hover:shadow-elevated" },
  violet: { icon: "bg-violet-500/15 text-violet-300 ring-violet-400/30", line: "via-violet-400", glow: "hover:shadow-elevated" },
  emerald: { icon: "bg-neon/10 text-neon ring-neon/30", line: "via-neon", glow: "hover:shadow-neon" },
  sky: { icon: "bg-sky-400/10 text-sky-300 ring-sky-400/30", line: "via-sky-400", glow: "hover:shadow-glow" },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  trend,
  hint,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  trend?: Trend;
  hint?: string;
}) {
  const t = TONES[tone];
  const TrendIcon = trend?.direction === "up" ? ArrowUpRight : trend?.direction === "down" ? ArrowDownRight : Minus;
  const good = trend ? (trend.positive ?? trend.direction === "up") : false;

  return (
    <div className={cn("group relative overflow-hidden rounded-xl border bg-card p-5 shadow-card transition-all", t.glow)}>
      <div aria-hidden className={cn("absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent opacity-70", t.line)} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        <span className={cn("flex size-9 items-center justify-center rounded-lg ring-1 ring-inset", t.icon)}>
          <Icon className="size-[18px]" strokeWidth={1.75} />
        </span>
      </div>
      <CountUp value={value} className="mt-2 block font-heading text-3xl font-bold tracking-tight" />
      <div className="mt-3 flex items-center gap-2 text-xs">
        {trend ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium",
              trend.direction === "flat"
                ? "bg-muted text-muted-foreground"
                : good
                  ? "bg-neon/10 text-neon"
                  : "bg-rose-500/10 text-rose-300"
            )}
          >
            <TrendIcon className="size-3.5" />
            {trend.label}
          </span>
        ) : null}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </div>
  );
}

/** Week-over-week trend from a list of ISO timestamps. */
export function weeklyTrend(dates: (string | null | undefined)[], now = Date.now()): Trend {
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  let thisWeek = 0;
  let lastWeek = 0;
  for (const d of dates) {
    if (!d) continue;
    const age = now - new Date(d).getTime();
    if (age < WEEK) thisWeek++;
    else if (age < 2 * WEEK) lastWeek++;
  }
  const diff = thisWeek - lastWeek;
  if (diff === 0) return { direction: "flat", label: `${thisWeek} this week` };
  return {
    direction: diff > 0 ? "up" : "down",
    label: `${diff > 0 ? "+" : ""}${diff} vs last week`,
  };
}
