"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string; ok?: boolean };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin: link an expert to a pending request. RLS limits this to admins. */
export async function assignExpert(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const requestId = String(formData.get("requestId") ?? "");
  const expertId = String(formData.get("expertId") ?? "");
  if (!UUID_RE.test(requestId)) return { error: "Invalid request." };
  if (!UUID_RE.test(expertId)) return { error: "Select an expert." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("assignments")
    .insert({ request_id: requestId, expert_id: expertId });

  if (error) {
    if (error.code === "23505") return { error: "This request already has an expert." };
    return { error: error.message };
  }

  refresh();
  return { ok: true };
}

/** Assigned expert: move a request from assigned/revision to in_progress. */
export async function startWork(requestId: string): Promise<ActionResult> {
  if (!UUID_RE.test(requestId)) return { error: "Invalid request." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .update({ status: "in_progress" })
    .eq("id", requestId)
    .in("status", ["assigned", "revision"])
    .select("id");

  if (error) return { error: error.message };
  if (!data?.length) return { error: "You cannot update this request." };
  refresh();
  return { ok: true };
}

/** Student: accept a delivery or ask for a revision. Triggers update the request status. */
export async function reviewDelivery(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const deliveryId = String(formData.get("deliveryId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const feedback = String(formData.get("feedback") ?? "").trim();

  if (!UUID_RE.test(deliveryId)) return { error: "Invalid delivery." };
  if (decision !== "accept" && decision !== "revision") return { error: "Invalid decision." };
  if (decision === "revision" && feedback.length < 5) {
    return { error: "Please describe what needs to change (at least 5 characters)." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deliveries")
    .update({
      status: decision === "accept" ? "accepted" : "revision_requested",
      feedback: decision === "revision" ? feedback : null,
    })
    .eq("id", deliveryId)
    .eq("status", "submitted")
    .select("id");

  if (error) return { error: error.message };
  if (!data?.length) return { error: "This delivery can no longer be reviewed." };

  refresh();
  return { ok: true };
}
