import Link from "next/link";
import { Search } from "lucide-react";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Stat, StatGroup } from "@/components/stat";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { displayName } from "@/lib/format";
import { one, type PersonRef, type RequestRow, type RequestStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AssignExpertForm } from "./assign-expert-form";
import { CopyLinkButton } from "./copy-button";
import { PageHeader } from "./page-header";
import { RequestsTable } from "./requests-table";

type AssignmentEmbed = { id: string; status: string; expert: PersonRef | PersonRef[] | null };
export type AdminRequestRow = RequestRow & {
  student: PersonRef | PersonRef[] | null;
  assignment: AssignmentEmbed | AssignmentEmbed[] | null;
};
export type AdminExpert = PersonRef & { created_at: string };

const FILTERS: { key: string; label: string; statuses?: RequestStatus[] }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending", statuses: ["open"] },
  { key: "active", label: "In progress", statuses: ["assigned", "in_progress", "revision"] },
  { key: "delivered", label: "Delivered", statuses: ["delivered"] },
  { key: "completed", label: "Completed", statuses: ["completed", "cancelled"] },
];

const ACTIVE: RequestStatus[] = ["assigned", "in_progress", "revision", "delivered"];
const DAY = 86_400_000;

/** Request-time clock (outside components so renders stay pure). */
function currentTime() {
  return Date.now();
}

/* ------------------------------------------------------------------ */
/* Data                                                                 */
/* ------------------------------------------------------------------ */

export async function AdminDashboard({ filter = "all", q = "" }: { filter?: string; q?: string }) {
  const supabase = await createClient();

  const [requestsRes, expertsRes] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "*, student:profiles!requests_student_id_fkey(id, full_name, email), assignment:assignments(id, status, expert:profiles!assignments_expert_id_fkey(id, full_name, email))"
      )
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email, created_at").eq("role", "expert").order("full_name"),
  ]);

  return (
    <>
      <RealtimeRefresh subscriptions={[{ table: "requests" }, { table: "assignments" }]} />
      <AdminDashboardView
        requests={(requestsRes.data ?? []) as unknown as AdminRequestRow[]}
        experts={(expertsRes.data ?? []) as AdminExpert[]}
        error={requestsRes.error?.message}
        filter={filter}
        q={q}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* View (pure — no data fetching)                                       */
/* ------------------------------------------------------------------ */

export function AdminDashboardView({
  requests,
  experts,
  error,
  filter,
  q,
}: {
  requests: AdminRequestRow[];
  experts: AdminExpert[];
  error?: string;
  filter: string;
  q: string;
}) {
  const now = currentTime();
  const count = (...s: RequestStatus[]) => requests.filter((r) => s.includes(r.status)).length;

  // Summary numbers
  const newThisWeek = requests.filter((r) => now - new Date(r.created_at).getTime() < 7 * DAY).length;
  const pending = requests.filter((r) => r.status === "open");
  const oldestPendingDays = pending.length
    ? Math.floor((now - Math.min(...pending.map((r) => new Date(r.created_at).getTime()))) / DAY)
    : 0;
  const load = new Map<string, number>();
  for (const r of requests) {
    const e = one(one(r.assignment)?.expert);
    if (e && ACTIVE.includes(r.status)) load.set(e.id, (load.get(e.id) ?? 0) + 1);
  }
  const available = experts.filter((e) => !load.get(e.id)).length;

  // Filter + search
  const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
  const needle = q.trim().toLowerCase();
  const visible = requests.filter((r) => {
    if (active.statuses && !active.statuses.includes(r.status)) return false;
    if (!needle) return true;
    const s = one(r.student);
    return [r.title, r.subject, s?.full_name, s?.email].some((v) => v?.toLowerCase().includes(needle));
  });

  const href = (key: string, query = q) => {
    const p = new URLSearchParams();
    if (key !== "all") p.set("status", key);
    if (query) p.set("q", query);
    const s = p.toString();
    return s ? `/dashboard?${s}` : "/dashboard";
  };

  return (
    <>
      <PageHeader title="Overview" description="All requests across the platform." />

      <StatGroup>
        <Stat label="Requests" value={requests.length} note={`${newThisWeek} new this week`} />
        <Stat
          label="Awaiting assignment"
          value={pending.length}
          note={
            pending.length
              ? `Oldest waiting ${oldestPendingDays === 0 ? "less than a day" : `${oldestPendingDays} day${oldestPendingDays === 1 ? "" : "s"}`}`
              : "Nothing waiting"
          }
        />
        <Stat label="In progress" value={count(...ACTIVE)} note={`${count("delivered")} awaiting student review`} />
        <Stat label="Experts" value={experts.length} note={`${available} available`} />
      </StatGroup>

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
        {/* Requests */}
        <section aria-labelledby="requests-heading" className="min-w-0">
          <h2 id="requests-heading" className="mb-3 text-base font-semibold">
            Requests
          </h2>

          {error ? (
            <p role="alert" className="rounded-lg border bg-card px-4 py-3 text-sm text-red-600">
              Couldn&apos;t load requests: {error}
            </p>
          ) : (
            <RequestsTable
              showStudent
              showExpert
              header={
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <nav aria-label="Filter by status" className="-mx-1 flex gap-0.5 overflow-x-auto">
                    {FILTERS.map((f) => {
                      const n = f.statuses ? count(...f.statuses) : requests.length;
                      const isActive = f.key === active.key;
                      return (
                        <Link
                          key={f.key}
                          href={href(f.key)}
                          scroll={false}
                          aria-current={isActive ? "true" : undefined}
                          className={cn(
                            "flex h-7 items-center gap-1.5 rounded-md px-2 text-sm whitespace-nowrap transition-colors",
                            isActive
                              ? "bg-muted font-medium text-foreground"
                              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                          )}
                        >
                          {f.label}
                          <span className="text-xs text-muted-foreground tabular-nums">{n}</span>
                        </Link>
                      );
                    })}
                  </nav>
                  <form action="/dashboard" role="search" className="relative sm:w-56">
                    {active.key !== "all" && <input type="hidden" name="status" value={active.key} />}
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <label htmlFor="request-search" className="sr-only">
                      Search requests
                    </label>
                    <input
                      id="request-search"
                      name="q"
                      type="search"
                      defaultValue={q}
                      placeholder="Search"
                      className="h-7 w-full rounded-md border border-input bg-card pr-2 pl-8 text-sm text-foreground placeholder:text-muted-foreground"
                    />
                  </form>
                </div>
              }
              empty={
                <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
                  <p className="text-sm text-muted-foreground">
                    {requests.length === 0
                      ? "No requests yet. They'll appear here as students submit them."
                      : needle
                        ? `No requests match “${q}”.`
                        : `No ${active.label.toLowerCase()} requests.`}
                  </p>
                  {requests.length > 0 && (
                    <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "sm" })}>
                      Clear filters
                    </Link>
                  )}
                </div>
              }
              rows={visible.map((r) => {
                const a = one(r.assignment);
                const expert = a && a.status !== "cancelled" ? one(a.expert) : null;
                return {
                  request: r,
                  student: one(r.student),
                  expert,
                  expertAction:
                    r.status === "open" && !expert ? <AssignExpertForm requestId={r.id} experts={experts} /> : undefined,
                };
              })}
            />
          )}
        </section>

        {/* Experts */}
        <section aria-labelledby="experts-heading">
          <h2 id="experts-heading" className="mb-3 text-base font-semibold">
            Experts
          </h2>
          <div className="rounded-lg border bg-card">
            {experts.length === 0 ? (
              <div className="flex flex-col items-start gap-3 px-4 py-4">
                <p className="text-sm text-muted-foreground">No experts have signed up yet.</p>
                <CopyLinkButton path="/signup?role=expert" label="Copy invite link" />
              </div>
            ) : (
              <ul className="max-h-[440px] overflow-y-auto">
                {experts.map((e) => {
                  const n = load.get(e.id) ?? 0;
                  return (
                    <li key={e.id} className="flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{displayName(e)}</p>
                        <p className="truncate text-xs text-muted-foreground">{e.email}</p>
                      </div>
                      <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {n === 0 ? "Available" : `${n} active`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
