import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { displayName, formatMoney, formatShortDate } from "@/lib/format";
import type { PersonRef, RequestRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export type TableRowData = {
  request: RequestRow;
  student?: PersonRef | null;
  expert?: PersonRef | null;
  /** Rendered in the Expert column when there is no expert (e.g. the assign control). */
  expertAction?: React.ReactNode;
};

const DONE = new Set(["completed", "cancelled"]);

/** Request-time clock (kept outside components so renders stay pure). */
function currentTime() {
  return Date.now();
}

function isOverdue(r: RequestRow, now: number) {
  return !!r.deadline && !DONE.has(r.status) && new Date(r.deadline).getTime() < now;
}

function Due({ r, now }: { r: RequestRow; now: number }) {
  const overdue = isOverdue(r, now);
  return (
    <span className={cn("whitespace-nowrap", overdue ? "font-medium text-red-600" : "text-muted-foreground")}>
      {formatShortDate(r.deadline)}
      {overdue && <span className="sr-only"> (overdue)</span>}
    </span>
  );
}

export function RequestsTable({
  rows,
  showStudent,
  showExpert,
  header,
  empty,
}: {
  rows: TableRowData[];
  showStudent?: boolean;
  showExpert?: boolean;
  /** Optional toolbar rendered above the table, inside the card. */
  header?: React.ReactNode;
  /** Rendered instead of the table body when there are no rows. */
  empty?: React.ReactNode;
}) {
  const now = currentTime();

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      {header && <div className="border-b px-3 py-2">{header}</div>}

      {rows.length === 0 ? (
        empty
      ) : (
        <>
          {/* ≥ md: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th scope="col" className="h-9 pr-3 pl-4 font-medium">Request</th>
                  <th scope="col" className="h-9 px-3 font-medium">Status</th>
                  {showStudent && <th scope="col" className="h-9 px-3 font-medium">Student</th>}
                  {showExpert && <th scope="col" className="h-9 px-3 font-medium">Expert</th>}
                  <th scope="col" className="h-9 px-3 font-medium">Due</th>
                  <th scope="col" className="h-9 pr-4 pl-3 text-right font-medium">Budget</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ request: r, student, expert, expertAction }) => (
                  <tr key={r.id} className="border-b transition-colors last:border-b-0 hover:bg-muted/60">
                    <td className="max-w-[260px] py-2.5 pr-3 pl-4">
                      <Link
                        href={`/dashboard/requests/${r.id}`}
                        className="block truncate font-medium text-foreground hover:underline"
                      >
                        {r.title}
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground">{r.subject}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={r.status} />
                    </td>
                    {showStudent && (
                      <td className="max-w-[160px] truncate px-3 py-2.5 text-foreground">
                        {student ? displayName(student) : "—"}
                      </td>
                    )}
                    {showExpert && (
                      <td className="px-3 py-2.5">
                        {expert ? (
                          <span className="block max-w-[160px] truncate text-foreground">{displayName(expert)}</span>
                        ) : (
                          (expertAction ?? <span className="text-muted-foreground">—</span>)
                        )}
                      </td>
                    )}
                    <td className="px-3 py-2.5">
                      <Due r={r} now={now} />
                    </td>
                    <td className="py-2.5 pr-4 pl-3 text-right text-foreground tabular-nums">
                      {formatMoney(r.budget)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* < md: stacked rows */}
          <ul className="md:hidden">
            {rows.map(({ request: r, student, expert, expertAction }) => (
              <li key={r.id} className="border-b px-4 py-3 last:border-b-0">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/dashboard/requests/${r.id}`} className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{r.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.subject}</p>
                  </Link>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {showStudent && student && <span>{displayName(student)}</span>}
                  {showExpert && expert && <span>→ {displayName(expert)}</span>}
                  <span>
                    Due <Due r={r} now={now} />
                  </span>
                  <span className="tabular-nums">{formatMoney(r.budget)}</span>
                </p>
                {showExpert && !expert && expertAction && <div className="mt-3">{expertAction}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
