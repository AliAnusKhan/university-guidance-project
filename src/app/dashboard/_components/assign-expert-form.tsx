"use client";

import { useActionState } from "react";
import { assignExpert, type ActionResult } from "../actions";
import type { PersonRef } from "@/lib/types";

export function AssignExpertForm({ requestId, experts }: { requestId: string; experts: PersonRef[] }) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(assignExpert, {});
  const none = experts.length === 0;

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex items-center gap-1.5">
        <label htmlFor={`expert-${requestId}`} className="sr-only">
          Expert
        </label>
        <select
          id={`expert-${requestId}`}
          name="expertId"
          required
          defaultValue=""
          disabled={pending || none}
          className="h-7 w-28 min-w-0 rounded-md border border-input bg-card px-2 text-sm text-foreground disabled:opacity-50"
        >
          <option value="" disabled>
            {none ? "No experts" : "Select…"}
          </option>
          {experts.map((e) => (
            <option key={e.id} value={e.id}>
              {e.full_name || e.email}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending || none}
          className="h-7 rounded-md border border-input bg-card px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {pending ? "Assigning…" : "Assign"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-xs text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
