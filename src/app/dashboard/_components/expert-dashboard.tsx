import { Briefcase, CheckCircle2, Clock, Send } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatCard, weeklyTrend } from "@/components/stat-card";
import { createClient } from "@/lib/supabase/server";
import { one, type PersonRef, type Profile, type RequestRow } from "@/lib/types";
import { LiveIndicator, PageHeader } from "./page-header";
import { RequestsTable } from "./requests-table";

type Row = {
  id: string;
  status: string;
  assigned_at: string;
  request: (RequestRow & { student: PersonRef | PersonRef[] | null }) | null;
};

export async function ExpertDashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select(
      "id, status, assigned_at, request:requests(*, student:profiles!requests_student_id_fkey(id, full_name, email))"
    )
    .eq("expert_id", profile.id)
    .neq("status", "cancelled")
    .order("assigned_at", { ascending: false });

  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.request);
  const by = (...s: RequestRow["status"][]) => rows.filter((r) => s.includes(r.request!.status)).length;
  const revisions = by("revision");

  return (
    <>
      <RealtimeRefresh
        subscriptions={[
          { table: "assignments", filter: `expert_id=eq.${profile.id}` },
          { table: "requests" },
        ]}
      />
      <PageHeader
        eyebrow="Expert workspace"
        title="Your assignments"
        description="Requests assigned to you by the admin team."
      />

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total assigned"
          value={rows.length}
          icon={Briefcase}
          tone="blue"
          trend={weeklyTrend(rows.map((r) => r.assigned_at))}
        />
        <StatCard
          label="To work on"
          value={by("assigned", "in_progress", "revision")}
          icon={Clock}
          tone="amber"
          hint={revisions ? `${revisions} need revision` : "No revisions pending"}
        />
        <StatCard label="Awaiting student review" value={by("delivered")} icon={Send} tone="violet" />
        <StatCard
          label="Completed"
          value={by("completed")}
          icon={CheckCircle2}
          tone="emerald"
          trend={weeklyTrend(rows.filter((r) => r.request!.status === "completed").map((r) => r.request!.updated_at))}
        />
      </div>

      {error ? (
        <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          Could not load assignments: {error.message}
        </p>
      ) : rows.length === 0 ? (
        <EmptyState
          variant="assignments"
          title="No assignments yet"
          description="When an admin assigns a request to you, it will appear here instantly."
        />
      ) : (
        <RequestsTable
          showStudent
          rows={rows.map((r) => ({ request: r.request!, student: one(r.request!.student) }))}
          header={
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Assigned requests</h2>
              <LiveIndicator />
            </div>
          }
        />
      )}
    </>
  );
}
