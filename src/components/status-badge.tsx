import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/lib/types";

/**
 * Neutral badge with a small semantic dot (Linear/Vercel style).
 * Colour is limited to the 6px dot so the UI stays gray + one accent.
 */
export const STATUS_META: Record<RequestStatus, { label: string; dot: string }> = {
  open: { label: "Pending", dot: "bg-amber-500" },
  assigned: { label: "Assigned", dot: "bg-sky-500" },
  in_progress: { label: "In progress", dot: "bg-primary" },
  delivered: { label: "Delivered", dot: "bg-violet-500" },
  revision: { label: "Revision", dot: "bg-orange-500" },
  completed: { label: "Completed", dot: "bg-green-600" },
  cancelled: { label: "Cancelled", dot: "bg-gray-400" },
};

export function StatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const s = STATUS_META[status] ?? STATUS_META.open;
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-sm border bg-card px-1.5 text-xs font-medium whitespace-nowrap text-foreground/80",
        className
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}
