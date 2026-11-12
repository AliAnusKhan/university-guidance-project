import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Check,
  Download,
  MessageSquareQuote,
  Package,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FileTypeIcon } from "@/components/file-type-icon";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { StatusBadge } from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { displayName, formatBytes, formatDate, formatMoney } from "@/lib/format";
import {
  one,
  type Attachment,
  type ChatMessage,
  type Delivery,
  type PersonRef,
  type RequestRow,
  type RequestStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { AssignExpertForm } from "../../_components/assign-expert-form";
import { DeliveryForm } from "./delivery-form";
import { OrderChat, type Participant } from "./order-chat";
import { ReviewActions, StartWorkButton } from "./review-actions";

export const metadata = { title: "Request" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type AssignmentEmbed = { id: string; expert_id: string; status: string; expert: PersonRef | PersonRef[] | null };
type RequestWithPeople = RequestRow & {
  student: PersonRef | PersonRef[] | null;
  assignment: AssignmentEmbed | AssignmentEmbed[] | null;
};

const DELIVERY_STATUS: Record<Delivery["status"], { label: string; className: string }> = {
  submitted: { label: "Awaiting review", className: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300" },
  accepted: { label: "Accepted", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300" },
  revision_requested: { label: "Revision requested", className: "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300" },
};

const STEPS = [
  { key: "open", label: "Pending" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In Progress" },
  { key: "delivered", label: "Delivered" },
  { key: "completed", label: "Completed" },
] as const;

function stepIndex(status: RequestStatus) {
  if (status === "revision") return 2;
  if (status === "cancelled") return -1;
  return STEPS.findIndex((s) => s.key === status);
}

async function RequestDetail({ params, searchParams }: Props) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const [profile, sp] = await Promise.all([requireProfile(), searchParams]);
  const supabase = await createClient();

  const { data: requestData } = await supabase
    .from("requests")
    .select(
      "*, student:profiles!requests_student_id_fkey(id, full_name, email), assignment:assignments(id, expert_id, status, expert:profiles!assignments_expert_id_fkey(id, full_name, email))"
    )
    .eq("id", id)
    .maybeSingle();

  if (!requestData) notFound();
  const request = requestData as unknown as RequestWithPeople;
  const student = one(request.student);
  const rawAssignment = one(request.assignment);
  const assignment = rawAssignment && rawAssignment.status !== "cancelled" ? rawAssignment : null;
  const expert = one(assignment?.expert);

  const isStudent = profile.id === request.student_id;
  const isAdmin = profile.role === "admin";
  const isExpert = !!assignment && assignment.expert_id === profile.id;
  const isParticipant = isStudent || isExpert || isAdmin;

  const [attachmentsRes, deliveriesRes, messagesRes, expertsRes] = await Promise.all([
    supabase.from("request_attachments").select("*").eq("request_id", id).order("created_at"),
    isParticipant
      ? supabase.from("deliveries").select("*").eq("request_id", id).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    isParticipant && assignment
      ? supabase
          .from("chat_messages")
          .select("id, request_id, sender_id, content, created_at, read_at")
          .eq("request_id", id)
          .order("created_at")
          .limit(500)
      : Promise.resolve({ data: [] }),
    isAdmin && !assignment
      ? supabase.from("profiles").select("id, full_name, email").eq("role", "expert").order("full_name")
      : Promise.resolve({ data: [] }),
  ]);

  const attachments = (attachmentsRes.data ?? []) as Attachment[];
  const deliveries = (deliveriesRes.data ?? []) as Delivery[];
  const messages = (messagesRes.data ?? []) as ChatMessage[];
  const experts = (expertsRes.data ?? []) as PersonRef[];

  // Short-lived download links for private files.
  const signed = async (bucket: string, paths: string[]) => {
    const urls: Record<string, string> = {};
    if (!paths.length) return urls;
    const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, 60 * 60);
    for (const d of data ?? []) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl;
    return urls;
  };
  const [attachmentUrls, deliveryUrls] = await Promise.all([
    signed("attachments", attachments.map((a) => a.file_path)),
    signed("deliveries", deliveries.flatMap((d) => (d.file_path ? [d.file_path] : []))),
  ]);

  const latest = deliveries[0];
  const canStart = isExpert && assignment?.status === "active" && request.status === "assigned";
  const canDeliver =
    isExpert && assignment?.status === "active" && ["assigned", "in_progress", "revision"].includes(request.status);
  const canReview = isStudent && request.status === "delivered" && latest?.status === "submitted";

  const participants: Participant[] = [];
  if (student) participants.push({ id: student.id, name: displayName(student), label: "Student" });
  if (expert) participants.push({ id: expert.id, name: displayName(expert), label: "Expert" });
  if (isAdmin && !participants.some((p) => p.id === profile.id)) {
    participants.push({ id: profile.id, name: displayName(profile), label: "Admin" });
  }

  const uploadFailed = typeof sp.upload_failed === "string" ? sp.upload_failed : null;
  const current = stepIndex(request.status);

  return (
    <>
      <RealtimeRefresh
        subscriptions={[
          { table: "requests", filter: `id=eq.${id}` },
          { table: "deliveries", filter: `request_id=eq.${id}` },
          { table: "assignments", filter: `request_id=eq.${id}` },
        ]}
      />

      {uploadFailed && (
        <div className="mb-6 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Your request was created, but these files failed to upload: {uploadFailed}
        </div>
      )}

      {/* Header card */}
      <div className="mb-6 overflow-hidden rounded-2xl border bg-card shadow-card">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={request.status} />
              <span className="text-xs text-muted-foreground">
                #{request.id.slice(0, 8)} · Posted {formatDate(request.created_at)}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold break-words sm:text-[1.75rem]">{request.title}</h1>
          </div>
          {canStart && <StartWorkButton requestId={id} />}
        </div>

        {/* Progress stepper */}
        {current >= 0 && (
          <ol className="grid grid-cols-5 border-t bg-muted/30 px-4 py-4 sm:px-6">
            {STEPS.map((s, i) => {
              const done = i < current || request.status === "completed";
              const active = i === current && request.status !== "completed";
              const revision = active && request.status === "revision";
              return (
                <li key={s.key} className="relative flex flex-col items-center gap-1.5 text-center">
                  {i > 0 && (
                    <span
                      aria-hidden
                      className={cn("absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2", i <= current ? "bg-primary" : "bg-border")}
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 flex size-7 items-center justify-center rounded-full text-xs font-semibold ring-4 ring-card",
                      done && "bg-primary text-primary-foreground",
                      active && !revision && "bg-primary text-primary-foreground shadow-glow",
                      revision && "bg-orange-500 text-white",
                      !done && !active && "border bg-card text-muted-foreground"
                    )}
                  >
                    {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn("text-[11px] font-medium sm:text-xs", done || active ? "text-foreground" : "text-muted-foreground")}>
                    {revision ? "Revision" : s.label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          {/* Details */}
          <section className="rounded-xl border bg-card shadow-card">
            <dl className="grid grid-cols-2 divide-x divide-y border-b sm:grid-cols-4 sm:divide-y-0">
              <Meta icon={BookOpen} label="Subject" value={request.subject} />
              <Meta icon={Wallet} label="Budget" value={formatMoney(request.budget)} />
              <Meta icon={CalendarClock} label="Deadline" value={formatDate(request.deadline, true)} />
              <div className="p-4">
                <dt className="text-xs text-muted-foreground">People</dt>
                <dd className="mt-1.5 flex items-center -space-x-1.5">
                  {student && <UserAvatar name={displayName(student)} seed={student.id} size="xs" />}
                  {expert ? (
                    <UserAvatar name={displayName(expert)} seed={expert.id} size="xs" />
                  ) : (
                    <span className="ml-3 text-xs text-muted-foreground">No expert yet</span>
                  )}
                </dd>
              </div>
            </dl>
            <div className="grid gap-4 border-b p-5 sm:grid-cols-2">
              <PersonCard role="Student" person={student} />
              {expert ? (
                <PersonCard role="Expert" person={expert} />
              ) : isAdmin && request.status === "open" ? (
                <div className="rounded-lg border border-dashed p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Assign an expert</p>
                  <AssignExpertForm requestId={id} experts={experts} />
                </div>
              ) : (
                <div className="flex items-center rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                  Waiting for an expert to be assigned…
                </div>
              )}
            </div>
            <div className="p-5">
              <h2 className="mb-2 text-sm font-semibold">Description</h2>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{request.description}</p>
            </div>
          </section>

          {/* Attachments */}
          <section className="rounded-xl border bg-card shadow-card">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <h2 className="font-semibold">Attachments</h2>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{attachments.length}</span>
            </div>
            {attachments.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted-foreground">No files were attached to this request.</p>
            ) : (
              <ul className="grid gap-2 p-3 sm:grid-cols-2">
                {attachments.map((a) => (
                  <FileRow key={a.id} name={a.file_name} size={a.file_size} url={attachmentUrls[a.file_path]} />
                ))}
              </ul>
            )}
          </section>

          {/* Deliveries */}
          {isParticipant && (assignment || deliveries.length > 0) && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Deliveries</h2>
                {deliveries.length > 0 && (
                  <span className="text-xs text-muted-foreground">{deliveries.length} submitted</span>
                )}
              </div>

              {canReview && latest && <ReviewActions deliveryId={latest.id} />}

              {canDeliver && assignment && (
                <DeliveryForm
                  requestId={id}
                  assignmentId={assignment.id}
                  expertId={profile.id}
                  isRevision={request.status === "revision"}
                />
              )}

              {deliveries.length === 0 ? (
                <EmptyState
                  compact
                  variant="deliveries"
                  title={isExpert ? "Nothing delivered yet" : "No deliveries yet"}
                  description={
                    isExpert
                      ? "When your work is ready, submit it above. The student is notified instantly."
                      : "Your expert's work will appear here as soon as it's submitted."
                  }
                />
              ) : (
                <ol className="relative space-y-4 border-l-2 border-dashed border-border pl-6">
                  {deliveries.map((d, i) => {
                    const s = DELIVERY_STATUS[d.status];
                    return (
                      <li key={d.id} className="relative">
                        <span className="absolute top-4 -left-[33px] flex size-4 items-center justify-center rounded-full bg-card ring-2 ring-primary">
                          <span className="size-1.5 rounded-full bg-primary" />
                        </span>
                        <div className="rounded-xl border bg-card p-5 shadow-card">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary">
                                <Package className="size-4" />
                              </span>
                              <div>
                                <p className="text-sm font-semibold">Delivery #{deliveries.length - i}</p>
                                <p className="text-xs text-muted-foreground">{formatDate(d.created_at, true)}</p>
                              </div>
                            </div>
                            <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset", s.className)}>
                              {s.label}
                            </span>
                          </div>
                          {d.message && (
                            <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{d.message}</p>
                          )}
                          {d.file_path && d.file_name && (
                            <ul className="mt-4">
                              <FileRow name={d.file_name} url={deliveryUrls[d.file_path]} />
                            </ul>
                          )}
                          {d.feedback && (
                            <div className="mt-4 flex gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm dark:border-orange-500/30 dark:bg-orange-500/10">
                              <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-orange-600 dark:text-orange-300" />
                              <div>
                                <p className="text-xs font-semibold text-orange-800 dark:text-orange-300">Student feedback</p>
                                <p className="mt-1 whitespace-pre-wrap">{d.feedback}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          )}
        </div>

        {/* Chat */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {isParticipant && assignment ? (
            <OrderChat
              requestId={id}
              currentUserId={profile.id}
              initialMessages={messages}
              participants={participants}
              canMarkRead={isStudent || isExpert}
            />
          ) : (
            <EmptyState
              variant="chat"
              title="Chat unlocks soon"
              description="A private chat opens here as soon as an expert is assigned to this request."
            />
          )}
        </aside>
      </div>
    </>
  );
}

function Meta({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="min-w-0 p-4">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-semibold">{value}</dd>
    </div>
  );
}

function PersonCard({ role, person }: { role: string; person: PersonRef | null }) {
  if (!person) return null;
  const name = displayName(person);
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-surface/60 p-3">
      <UserAvatar name={name} seed={person.id} size="md" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{role}</p>
        <p className="truncate text-sm font-semibold">{name}</p>
      </div>
    </div>
  );
}

function FileRow({ name, size, url }: { name: string; size?: number | null; url?: string }) {
  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card p-2.5 pr-3 shadow-card transition-colors hover:border-primary/30">
      <FileTypeIcon name={name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{size ? formatBytes(size) : "File"}</p>
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
          aria-label={`Download ${name}`}
          title="Download"
        >
          <Download className="size-4" />
        </a>
      ) : (
        <span className="text-xs text-muted-foreground">Unavailable</span>
      )}
    </li>
  );
}

export default function RequestPage(props: Props) {
  return (
    <div>
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-2xl border bg-card shadow-card" />}>
        <RequestDetail {...props} />
      </Suspense>
    </div>
  );
}
