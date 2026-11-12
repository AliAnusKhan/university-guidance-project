"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CalendarClock, FileText, Loader2, Paperclip, Send, Wallet } from "lucide-react";
import { FileDropzone, type FileItem } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { storageKey } from "@/lib/format";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const SUBJECTS = [
  "Computer Science", "Mathematics", "Physics", "Chemistry", "Biology", "Business",
  "Economics", "Engineering", "English", "Psychology", "Statistics", "Law",
];

type Errors = Partial<Record<"title" | "subject" | "description" | "budget" | "deadline", string>>;

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 border-b px-6 py-7 last:border-b-0 md:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary ring-1 ring-primary/10">
          <Icon className="size-4" />
        </span>
        <h2 className="mt-3 font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function NewRequestForm({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<FileItem[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const submitting = status !== null;

  const setItemState = (id: string, patch: Partial<FileItem>) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    const subject = String(fd.get("subject") ?? "").trim();
    const description = String(fd.get("description") ?? "").trim();
    const budgetRaw = String(fd.get("budget") ?? "").trim();
    const deadlineRaw = String(fd.get("deadline") ?? "");

    const v: Errors = {};
    if (title.length < 3) v.title = "Title must be at least 3 characters.";
    if (subject.length < 2) v.subject = "Enter a subject.";
    if (description.length < 20) v.description = "Please describe your request (at least 20 characters).";
    const budget = budgetRaw ? Number(budgetRaw) : null;
    if (budget !== null && (Number.isNaN(budget) || budget < 0)) v.budget = "Enter a valid amount.";
    const deadline = deadlineRaw ? new Date(deadlineRaw) : null;
    if (!deadline || Number.isNaN(deadline.getTime())) v.deadline = "Choose a deadline.";
    else if (deadline.getTime() < Date.now()) v.deadline = "Deadline must be in the future.";
    setErrors(v);
    if (Object.keys(v).length) return;

    const supabase = createClient();
    setStatus("Creating request…");

    const { data: request, error } = await supabase
      .from("requests")
      .insert({ student_id: studentId, title, subject, description, budget, deadline: deadline!.toISOString() })
      .select("id")
      .single();

    if (error || !request) {
      setStatus(null);
      setFormError(error?.message ?? "Could not create the request.");
      return;
    }

    const failed: string[] = [];
    for (const [i, it] of items.entries()) {
      setStatus(`Uploading ${i + 1} of ${items.length}…`);
      setItemState(it.id, { state: "uploading" });
      const path = storageKey(request.id, it.file.name);
      const { error: upErr } = await supabase.storage
        .from("attachments")
        .upload(path, it.file, { contentType: it.file.type || undefined });
      const { error: rowErr } = upErr
        ? { error: upErr }
        : await supabase.from("request_attachments").insert({
            request_id: request.id,
            uploaded_by: studentId,
            file_name: it.file.name,
            file_path: path,
            file_size: it.file.size,
            mime_type: it.file.type || null,
          });
      if (rowErr) {
        failed.push(it.file.name);
        setItemState(it.id, { state: "error", error: rowErr.message });
      } else {
        setItemState(it.id, { state: "done" });
      }
    }

    setStatus("Done! Redirecting…");
    const q = failed.length ? `?upload_failed=${encodeURIComponent(failed.join(", "))}` : "";
    router.push(`/dashboard/requests/${request.id}${q}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-2xl border bg-card shadow-card">
      {formError && (
        <div role="alert" className="flex gap-2 border-b border-destructive/20 bg-destructive/5 px-6 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {formError}
        </div>
      )}

      <Section icon={FileText} title="Request details" description="A clear title and description help us match the right expert.">
        <FieldGroup className="gap-5">
          <Field data-invalid={!!errors.title || undefined}>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input id="title" name="title" placeholder="e.g. Help with Data Structures assignment 3" maxLength={200} aria-invalid={!!errors.title || undefined} className="h-10" disabled={submitting} />
            <FieldError>{errors.title}</FieldError>
          </Field>
          <Field data-invalid={!!errors.subject || undefined}>
            <FieldLabel htmlFor="subject">Subject</FieldLabel>
            <Input id="subject" name="subject" placeholder="e.g. Computer Science" maxLength={100} list="subject-suggestions" aria-invalid={!!errors.subject || undefined} className="h-10" disabled={submitting} />
            <datalist id="subject-suggestions">
              {SUBJECTS.map((s) => <option key={s} value={s} />)}
            </datalist>
            <FieldError>{errors.subject}</FieldError>
          </Field>
          <Field data-invalid={!!errors.description || undefined}>
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <Textarea
              id="description"
              name="description"
              rows={7}
              placeholder="Explain the task, requirements, word count, referencing style, marking criteria…"
              aria-invalid={!!errors.description || undefined}
              disabled={submitting}
            />
            {errors.description ? <FieldError>{errors.description}</FieldError> : <FieldDescription>The more detail, the better the result.</FieldDescription>}
          </Field>
        </FieldGroup>
      </Section>

      <Section icon={Wallet} title="Budget & deadline" description="Set what you're comfortable paying and when you need it.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.budget || undefined}>
            <FieldLabel htmlFor="budget">Budget (USD)</FieldLabel>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">$</span>
              <Input id="budget" name="budget" type="number" min={0} step="0.01" inputMode="decimal" placeholder="50.00" aria-invalid={!!errors.budget || undefined} className="h-10 pl-7" disabled={submitting} />
            </div>
            {errors.budget ? <FieldError>{errors.budget}</FieldError> : <FieldDescription>Optional</FieldDescription>}
          </Field>
          <Field data-invalid={!!errors.deadline || undefined}>
            <FieldLabel htmlFor="deadline">Deadline</FieldLabel>
            <div className="relative">
              <CalendarClock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="deadline" name="deadline" type="datetime-local" aria-invalid={!!errors.deadline || undefined} className="h-10 pl-9" disabled={submitting} />
            </div>
            <FieldError>{errors.deadline}</FieldError>
          </Field>
        </div>
      </Section>

      <Section icon={Paperclip} title="Attachments" description="Briefs, rubrics, lecture notes or drafts. Only you and your expert can access them.">
        <FileDropzone
          items={items}
          onChange={setItems}
          maxFiles={MAX_FILES}
          maxSize={MAX_FILE_SIZE}
          disabled={submitting}
          label="PDF, DOCX, images, ZIP…"
        />
      </Section>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t bg-muted/30 px-6 py-4 sm:flex-row sm:items-center">
        <p className="text-xs text-muted-foreground">An admin will review and assign an expert shortly after you submit.</p>
        <Button type="submit" disabled={submitting} className="h-10 px-5 shadow-card">
          {submitting ? <Loader2 className="animate-spin" /> : <Send data-icon="inline-start" />}
          {status ?? "Submit request"}
        </Button>
      </div>
    </form>
  );
}
