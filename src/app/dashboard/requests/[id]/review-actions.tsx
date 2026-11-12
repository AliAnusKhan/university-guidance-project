"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Inbox, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { reviewDelivery, startWork, type ActionResult } from "../../actions";

export function ReviewActions({ deliveryId }: { deliveryId: string }) {
  const [acceptState, acceptAction, accepting] = useActionState<ActionResult, FormData>(reviewDelivery, {});
  const [open, setOpen] = useState(false);
  const [revState, revAction, requesting] = useActionState<ActionResult, FormData>(async (prev, fd) => {
    const result = await reviewDelivery(prev, fd);
    if (result.ok) setOpen(false);
    return result;
  }, {});

  return (
    <div className="relative overflow-hidden rounded-xl border border-violet-200 bg-linear-to-br from-violet-50 to-card p-5 shadow-card dark:border-violet-500/30 dark:from-violet-500/10">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white shadow-card">
          <Inbox className="size-4" />
        </span>
        <div>
          <h3 className="font-semibold">Your delivery is ready for review</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Accept it to complete the request, or ask the expert for specific changes.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 sm:pl-12">
        <form action={acceptAction}>
          <input type="hidden" name="deliveryId" value={deliveryId} />
          <input type="hidden" name="decision" value="accept" />
          <Button type="submit" disabled={accepting || requesting} className="h-9">
            <Check data-icon="inline-start" /> {accepting ? "Accepting…" : "Accept & complete"}
          </Button>
        </form>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={<Button variant="outline" className="h-9" disabled={accepting || requesting} />}
          >
            <RotateCcw data-icon="inline-start" /> Request revision
          </DialogTrigger>
          <DialogContent>
            <form action={revAction} className="grid gap-4">
              <DialogHeader>
                <DialogTitle>Request a revision</DialogTitle>
                <DialogDescription>
                  Tell the expert exactly what needs to change. They will see your feedback.
                </DialogDescription>
              </DialogHeader>
              <input type="hidden" name="deliveryId" value={deliveryId} />
              <input type="hidden" name="decision" value="revision" />
              <Field data-invalid={!!revState.error || undefined}>
                <FieldLabel htmlFor="feedback">Feedback</FieldLabel>
                <Textarea id="feedback" name="feedback" rows={5} required minLength={5} autoFocus />
                <FieldError>{revState.error}</FieldError>
              </Field>
              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
                <Button type="submit" disabled={requesting}>
                  {requesting ? "Sending…" : "Send revision request"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {acceptState.error && <p className="mt-3 text-sm text-destructive">{acceptState.error}</p>}
    </div>
  );
}

export function StartWorkButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <Button
        className="h-9 w-fit"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await startWork(requestId);
            setError(res.error ?? null);
          })
        }
      >
        <Play data-icon="inline-start" /> {pending ? "Updating…" : "Mark as in progress"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
