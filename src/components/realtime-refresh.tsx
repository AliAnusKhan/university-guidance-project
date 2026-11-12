"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

type Subscription = {
  table: "requests" | "assignments" | "deliveries" | "chat_messages" | "request_attachments";
  /** Realtime filter, e.g. `student_id=eq.<uuid>` */
  filter?: string;
};

/**
 * Subscribes to Postgres changes and re-renders the current server page
 * (router.refresh) whenever a matching row changes. RLS still applies.
 */
export function RealtimeRefresh({ subscriptions }: { subscriptions: Subscription[] }) {
  const router = useRouter();
  const key = JSON.stringify(subscriptions);

  useEffect(() => {
    const subs: Subscription[] = JSON.parse(key);
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 250);
    };

    (async () => {
      // Make sure Realtime uses the signed-in user's JWT so RLS applies.
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel = supabase.channel(`refresh:${crypto.randomUUID()}`);
      for (const s of subs) {
        channel.on(
          "postgres_changes",
          { event: "*", schema: "public", table: s.table, ...(s.filter ? { filter: s.filter } : {}) },
          refresh
        );
      }
      channel.subscribe();
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (channel) supabase.removeChannel(channel);
    };
  }, [key, router]);

  return null;
}
