import { cn } from "@/lib/utils";

export function initials(name: string) {
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

const SIZES = {
  xs: "size-5 text-[10px]",
  sm: "size-7 text-[11px]",
  md: "size-8 text-xs",
  lg: "size-10 text-sm",
};

/** Neutral initials avatar. */
export function UserAvatar({
  name,
  size = "sm",
  className,
  online,
}: {
  name: string;
  /** @deprecated colour is neutral now; kept for older call sites */
  seed?: string;
  size?: keyof typeof SIZES;
  className?: string;
  online?: boolean;
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center justify-center rounded-full border bg-muted font-medium text-muted-foreground select-none",
          SIZES[size]
        )}
      >
        {initials(name)}
      </span>
      {online !== undefined && (
        <span
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card",
            online ? "bg-green-600" : "bg-gray-300"
          )}
        />
      )}
    </span>
  );
}
