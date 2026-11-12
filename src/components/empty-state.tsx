import { cn } from "@/lib/utils";

type Variant = "requests" | "experts" | "chat" | "deliveries" | "assignments";

/** Lightweight inline vector illustrations (theme-aware via CSS variables). */
function Illustration({ variant }: { variant: Variant }) {
  const common = "h-28 w-auto";
  switch (variant) {
    case "experts":
      return (
        <svg viewBox="0 0 160 110" className={common} aria-hidden fill="none">
          <ellipse cx="80" cy="100" rx="58" ry="6" className="fill-slate-200/70 dark:fill-white/5" />
          <circle cx="50" cy="44" r="14" className="fill-blue-100 stroke-blue-300 dark:fill-blue-500/15 dark:stroke-blue-400/40" strokeWidth="1.5" />
          <path d="M28 88c0-13 10-22 22-22s22 9 22 22" className="fill-blue-50 stroke-blue-300 dark:fill-blue-500/10 dark:stroke-blue-400/40" strokeWidth="1.5" />
          <circle cx="110" cy="44" r="14" className="fill-slate-100 stroke-slate-300 dark:fill-white/5 dark:stroke-white/20" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M88 88c0-13 10-22 22-22s22 9 22 22" className="fill-slate-50 stroke-slate-300 dark:fill-white/5 dark:stroke-white/20" strokeWidth="1.5" strokeDasharray="4 3" />
          <circle cx="128" cy="26" r="9" className="fill-blue-500" />
          <path d="M128 22v8M124 26h8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 160 110" className={common} aria-hidden fill="none">
          <ellipse cx="80" cy="100" rx="52" ry="6" className="fill-slate-200/70 dark:fill-white/5" />
          <rect x="22" y="18" width="78" height="40" rx="12" className="fill-slate-100 stroke-slate-300 dark:fill-white/5 dark:stroke-white/20" strokeWidth="1.5" />
          <path d="M36 58l-4 12 14-12" className="fill-slate-100 stroke-slate-300 dark:fill-white/5 dark:stroke-white/20" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="34" y="31" width="44" height="5" rx="2.5" className="fill-slate-300 dark:fill-white/20" />
          <rect x="34" y="41" width="30" height="5" rx="2.5" className="fill-slate-300 dark:fill-white/20" />
          <rect x="62" y="48" width="76" height="36" rx="12" className="fill-blue-500" />
          <path d="M124 84l6 10-16-10" className="fill-blue-500" />
          <circle cx="86" cy="66" r="3.5" fill="#fff" />
          <circle cx="100" cy="66" r="3.5" fill="#fff" fillOpacity=".75" />
          <circle cx="114" cy="66" r="3.5" fill="#fff" fillOpacity=".5" />
        </svg>
      );
    case "deliveries":
      return (
        <svg viewBox="0 0 160 110" className={common} aria-hidden fill="none">
          <ellipse cx="80" cy="100" rx="52" ry="6" className="fill-slate-200/70 dark:fill-white/5" />
          <path d="M40 46l40-18 40 18v38l-40 14-40-14V46Z" className="fill-slate-50 stroke-slate-300 dark:fill-white/5 dark:stroke-white/20" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40 46l40 16 40-16M80 62v36" className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M60 37l40 17" className="stroke-blue-400" strokeWidth="5" strokeLinecap="round" />
          <circle cx="124" cy="28" r="12" className="fill-blue-500" />
          <path d="M119 28l3.5 3.5L129 25" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      // requests / assignments: stacked documents
      return (
        <svg viewBox="0 0 160 110" className={common} aria-hidden fill="none">
          <ellipse cx="80" cy="100" rx="56" ry="6" className="fill-slate-200/70 dark:fill-white/5" />
          <rect x="44" y="22" width="62" height="74" rx="8" transform="rotate(-8 44 22)" className="fill-slate-100 stroke-slate-300 dark:fill-white/5 dark:stroke-white/15" strokeWidth="1.5" />
          <rect x="54" y="14" width="62" height="78" rx="8" className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-white/20" strokeWidth="1.5" />
          <rect x="64" y="28" width="30" height="6" rx="3" className="fill-blue-400" />
          <rect x="64" y="42" width="42" height="4" rx="2" className="fill-slate-200 dark:fill-white/15" />
          <rect x="64" y="52" width="36" height="4" rx="2" className="fill-slate-200 dark:fill-white/15" />
          <rect x="64" y="62" width="40" height="4" rx="2" className="fill-slate-200 dark:fill-white/15" />
          <rect x="64" y="72" width="24" height="4" rx="2" className="fill-slate-200 dark:fill-white/15" />
          <circle cx="118" cy="82" r="14" className="fill-blue-500" />
          <path d="M118 76v12M112 82h12" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          {variant === "assignments" && <circle cx="40" cy="30" r="4" className="fill-blue-200 dark:fill-blue-400/40" />}
        </svg>
      );
  }
}

export function EmptyState({
  variant = "requests",
  title,
  description,
  action,
  className,
  compact,
}: {
  variant?: Variant;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed bg-card text-center",
        compact ? "px-6 py-8" : "px-6 py-14",
        className
      )}
    >
      <Illustration variant={variant} />
      <p className="mt-4 font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
