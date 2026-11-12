import Link from "next/link";
import { CheckCircle2, FileText, Inbox, Loader, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatCard, weeklyTrend } from "@/components/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import type { Profile, RequestRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LiveIndicator, PageHeader } from "./page-header";
import { RequestsTable } from "./requests-table";

export async function StudentDashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .eq("student_id", profile.id)
    .order("created_at", { ascending: false });

  const requests = (data ?? []) as RequestRow[];
  const count = (...s: RequestRow["status"][]) => requests.filter((r) => s.includes(r.status)).length;
  const awaiting = count("delivered");

  const newButton = (
    <Link href="/dashboard/requests/new" className={cn(buttonVariants(), "h-10 px-4 shadow-card")}>
      <Plus data-icon="inline-start" /> New request
    </Link>
  );

  return (
    <>
      <RealtimeRefresh subscriptions={[{ table: "requests", filter: `student_id=eq.${profile.id}` }]} />
      <PageHeader
        eyebrow="Student workspace"
        title={`Welcome back, ${profile.full_name?.split(" ")[0] ?? "there"}`}
        description="Track every request from posted to completed."
        action={newButton}
      />

      {awaiting > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200">
          <Inbox className="size-4 shrink-0" />
          <span>
            You have <strong>{awaiting}</strong> {awaiting === 1 ? "delivery" : "deliveries"} waiting for your review.
          </span>
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total requests"
          value={requests.length}
          icon={FileText}
          tone="blue"
          trend={weeklyTrend(requests.map((r) => r.created_at))}
        />
        <StatCard
          label="In progress"
          value={count("open", "assigned", "in_progress", "revision")}
          icon={Loader}
          tone="sky"
          hint={`${count("open")} pending assignment`}
        />
        <StatCard
          label="Awaiting your review"
          value={awaiting}
          icon={Inbox}
          tone="violet"
          hint={awaiting ? "Action needed" : "All caught up"}
        />
        <StatCard
          label="Completed"
          value={count("completed")}
          icon={CheckCircle2}
          tone="emerald"
          trend={weeklyTrend(requests.filter((r) => r.status === "completed").map((r) => r.updated_at))}
        />
      </div>

      {error ? (
        <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          Could not load requests: {error.message}
        </p>
      ) : requests.length === 0 ? (
        <EmptyState
          variant="requests"
          title="No requests yet"
          description="Post your first request — describe what you need, attach files, and we'll match you with an expert."
          action={newButton}
        />
      ) : (
        <RequestsTable
          rows={requests.map((r) => ({ request: r }))}
          header={
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">My requests</h2>
              <LiveIndicator />
            </div>
          }
        />
      )}
    </>
  );
}
