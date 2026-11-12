"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { FileDropzone, type FileItem } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { storageKey } from "@/lib/format";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export function DeliveryForm({
  requestId,
  assignmentId,
  expertId,
  isRevision,
}: {
  requestId: string;
  assignmentId: string;
  expertId: string;
  isRevision: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<FileItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const note = message.trim();
    const item = items[0];
    if (!note && !item) return setError("Add notes or attach a file.");

    const supabase = createClient();
    let filePath: string | null = null;

    if (item) {
      setBusy("Uploading file…");
      setItems([{ ...item, state: "uploading" }]);
      filePath = storageKey(requestId, item.file.name);
      const { error: upErr } = await supabase.storage
        .from("deliveries")
        .upload(filePath, item.file, { contentType: item.file.type || undefined });
      if (upErr) {
        setItems([{ ...item, state: "error", error: upErr.message }]);
        setBusy(null);
        return setError(`Upload failed: ${upErr.message}`);
      }
      setItems([{ ...item, state: "done" }]);
    }

    setBusy("Submitting delivery…");
    const { error: insErr } = await supabase.from("deliveries").insert({
      assignment_id: assignmentId,
      request_id: requestId,
      submitted_by: expertId,
      message: note || null,
      file_name: item ? item.file.name : null,
      file_path: filePath,
    });
    setBusy(null);
    if (insErr) return setError(insErr.message);

    setMessage("");
    setItems([]);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="overflow-hidden rounded-xl border bg-card shadow-card">
      <div className="border-b bg-linear-to-r from-accent/70 to-transparent px-5 py-4">
        <h3 className="font-semibold">{isRevision ? "Submit revised delivery" : "Submit final delivery"}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {isRevision
            ? "Address the student's feedback, then upload the updated work."
            : "The student will be notified instantly and can accept or request changes."}
        </p>
      </div>
      <div className="p-5">
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="delivery-message">Notes for the student</FieldLabel>
            <Textarea
              id="delivery-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              placeholder="Summarise what you did, how to use the files, and anything to double-check."
              disabled={!!busy}
            />
          </Field>
          <Field>
            <FieldLabel>Delivery file</FieldLabel>
            <FileDropzone
              items={items}
              onChange={setItems}
              maxFiles={1}
              maxSize={MAX_FILE_SIZE}
              disabled={!!busy}
              label="PDF, DOCX, ZIP, code, slides…"
            />
          </Field>
          {error && (
            <p className="flex items-center gap-1.5 text-sm text-destructive">
              <AlertCircle className="size-4" /> {error}
            </p>
          )}
          <div className="flex justify-end">
            <Button type="submit" disabled={!!busy} className="h-10 px-4 shadow-card">
              {busy ? <Loader2 className="animate-spin" /> : <Send data-icon="inline-start" />}
              {busy ?? "Submit delivery"}
            </Button>
          </div>
        </FieldGroup>
      </div>
    </form>
  );
}
