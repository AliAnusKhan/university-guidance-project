"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, CheckCheck, Clock, RotateCw, SendHorizontal } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { EmptyState } from "@/components/empty-state";
import { UserAvatar } from "@/components/user-avatar";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

export type Participant = { id: string; name: string; label: string };

type LocalMessage = ChatMessage & { pending?: boolean; failed?: boolean };

type Props = {
  requestId: string;
  currentUserId: string;
  initialMessages: ChatMessage[];
  participants: Participant[];
  /** Only the student and expert mark messages as read (not admins). */
  canMarkRead: boolean;
};

const SELECT = "id, request_id, sender_id, content, created_at, read_at";
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short" });

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return dayFmt.format(d);
}

export function OrderChat({ requestId, currentUserId, initialMessages, participants, canMarkRead }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<LocalMessage[]>(initialMessages);
  const [text, setText] = useState("");
  const [live, setLive] = useState(false);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [typing, setTyping] = useState<Record<string, number>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const presenceRef = useRef<RealtimeChannel | null>(null);
  const lastTypingSent = useRef(0);

  const people = useMemo(() => Object.fromEntries(participants.map((p) => [p.id, p])), [participants]);
  const others = participants.filter((p) => p.id !== currentUserId);

  const upsert = useCallback((m: LocalMessage, replaceId?: string) => {
    setMessages((prev) => {
      const without = prev.filter((p) => p.id !== m.id && p.id !== replaceId);
      return [...without, m].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });
  }, []);

  const markRead = useCallback(async () => {
    if (!canMarkRead || document.visibilityState !== "visible") return;
    await supabase
      .from("chat_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("request_id", requestId)
      .neq("sender_id", currentUserId)
      .is("read_at", null);
  }, [supabase, requestId, currentUserId, canMarkRead]);

  // Postgres changes: new messages + read receipts.
  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel = supabase
        .channel(`chat-db:${requestId}:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "chat_messages", filter: `request_id=eq.${requestId}` },
          (payload) => {
            const m = payload.new as ChatMessage;
            upsert(m);
            if (m.sender_id !== currentUserId) {
              setTyping((t) => ({ ...t, [m.sender_id]: 0 }));
              markRead();
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "chat_messages", filter: `request_id=eq.${requestId}` },
          (payload) => upsert(payload.new as ChatMessage)
        )
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
    })();
    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [supabase, requestId, currentUserId, upsert, markRead]);

  // Presence (who is online) + typing broadcasts.
  useEffect(() => {
    const channel = supabase.channel(`chat-presence:${requestId}`, {
      config: { presence: { key: currentUserId } },
    });
    presenceRef.current = channel;
    channel
      .on("presence", { event: "sync" }, () => {
        setOnline(new Set(Object.keys(channel.presenceState())));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const id = (payload as { userId?: string })?.userId;
        if (id && id !== currentUserId) setTyping((t) => ({ ...t, [id]: Date.now() }));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await channel.track({ online_at: new Date().toISOString() });
      });
    return () => {
      presenceRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [supabase, requestId, currentUserId]);

  // Expire typing indicators.
  useEffect(() => {
    const t = setInterval(() => {
      setTyping((prev) => {
        const now = Date.now();
        const next = Object.fromEntries(Object.entries(prev).filter(([, ts]) => now - ts < 3500));
        return Object.keys(next).length === Object.keys(prev).length ? prev : next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Mark as read on open and when the tab becomes visible again.
  useEffect(() => {
    markRead();
    const onVis = () => markRead();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [markRead]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  async function deliver(content: string, tempId: string) {
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({ request_id: requestId, sender_id: currentUserId, content })
      .select(SELECT)
      .single();
    if (error || !data) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
      return;
    }
    upsert(data as ChatMessage, tempId);
  }

  function send() {
    const content = text.trim();
    if (!content) return;
    const tempId = `temp-${crypto.randomUUID()}`;
    upsert({
      id: tempId,
      request_id: requestId,
      sender_id: currentUserId,
      content,
      created_at: new Date().toISOString(),
      read_at: null,
      pending: true,
    });
    setText("");
    if (textareaRef.current) textareaRef.current.style.height = "";
    deliver(content, tempId);
  }

  function retry(m: LocalMessage) {
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, failed: false, pending: true } : x)));
    deliver(m.content, m.id);
  }

  function onType(value: string) {
    setText(value);
    const now = Date.now();
    if (value && now - lastTypingSent.current > 2000 && presenceRef.current) {
      lastTypingSent.current = now;
      presenceRef.current.send({ type: "broadcast", event: "typing", payload: { userId: currentUserId } });
    }
  }

  const typingNames = Object.entries(typing)
    .filter(([, ts]) => ts > 0)
    .map(([id]) => people[id]?.name.split(" ")[0] ?? "Someone");

  return (
    <div className="flex h-[620px] flex-col overflow-hidden rounded-xl border bg-card shadow-card">
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <div className="flex -space-x-2">
          {others.slice(0, 3).map((p) => (
            <UserAvatar key={p.id} name={p.name} seed={p.id} size="sm" online={online.has(p.id)} />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {others.length ? others.map((p) => p.name.split(" ")[0]).join(", ") : "Order chat"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {others.some((p) => online.has(p.id))
              ? `${others.filter((p) => online.has(p.id)).map((p) => p.label).join(", ")} online now`
              : "Messages are delivered instantly"}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            live
              ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "bg-muted text-muted-foreground ring-border"
          )}
        >
          <span className={cn("size-1.5 rounded-full", live ? "bg-emerald-500" : "bg-muted-foreground/50")} />
          {live ? "Live" : "Connecting"}
        </span>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto bg-surface/60 px-4 py-4" aria-live="polite">
        {messages.length === 0 ? (
          <EmptyState
            compact
            variant="chat"
            className="border-0 bg-transparent"
            title="Start the conversation"
            description="Say hello, share requirements, or ask a question. Messages appear instantly."
          />
        ) : (
          messages.map((m, i) => {
            const prev = messages[i - 1];
            const next = messages[i + 1];
            const mine = m.sender_id === currentUserId;
            const who = people[m.sender_id] ?? { id: m.sender_id, name: "Admin", label: "Admin" };
            const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString();
            const grouped = !!prev && !newDay && prev.sender_id === m.sender_id &&
              new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
            const lastInGroup = !next || next.sender_id !== m.sender_id ||
              new Date(next.created_at).toDateString() !== new Date(m.created_at).toDateString() ||
              new Date(next.created_at).getTime() - new Date(m.created_at).getTime() >= 5 * 60_000;

            return (
              <div key={m.id}>
                {newDay && (
                  <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    <span suppressHydrationWarning>{dayLabel(m.created_at)}</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}
                <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-1" : "mt-4")}>
                  {!mine && (
                    <span className="w-7 shrink-0">
                      {lastInGroup && <UserAvatar name={who.name} seed={who.id} size="xs" className="[&>span]:size-7" />}
                    </span>
                  )}
                  <div className={cn("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
                    {!grouped && !mine && (
                      <span className="mb-1 ml-1 text-[11px] font-medium text-muted-foreground">
                        {who.name} <span className="font-normal">· {who.label}</span>
                      </span>
                    )}
                    <div
                      className={cn(
                        "px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap shadow-card",
                        mine
                          ? "rounded-2xl rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-2xl rounded-bl-md border bg-card",
                        m.pending && "opacity-70",
                        m.failed && "bg-destructive/10 text-destructive ring-1 ring-destructive/30"
                      )}
                    >
                      {m.content}
                    </div>
                    {lastInGroup && (
                      <span className="mt-1 flex items-center gap-1 px-1 text-[10px] text-muted-foreground">
                        <time dateTime={m.created_at} suppressHydrationWarning>
                          {timeFmt.format(new Date(m.created_at))}
                        </time>
                        {mine && <MessageStatus m={m} onRetry={() => retry(m)} />}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {typingNames.length > 0 && (
          <div className="mt-3 ml-9 inline-flex items-center gap-2 rounded-2xl rounded-bl-md border bg-card px-3 py-2 text-xs text-muted-foreground shadow-card">
            <span className="flex gap-0.5">
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                  style={{ animationDelay: `${d * 150}ms` }}
                />
              ))}
            </span>
            {typingNames.join(", ")} is typing…
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        className="border-t bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2 rounded-xl border bg-background p-1.5 shadow-card transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              onType(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Write a message…"
            rows={1}
            maxLength={5000}
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted-foreground"
            aria-label="Message"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-card transition-all hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
            aria-label="Send message"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-muted-foreground">
          <kbd className="font-sans font-medium">Enter</kbd> to send · <kbd className="font-sans font-medium">Shift + Enter</kbd> for a new line
        </p>
      </form>
    </div>
  );
}

function MessageStatus({ m, onRetry }: { m: LocalMessage; onRetry: () => void }) {
  if (m.failed) {
    return (
      <button type="button" onClick={onRetry} className="flex items-center gap-1 font-medium text-destructive hover:underline">
        <AlertCircle className="size-3" /> Failed · Retry <RotateCw className="size-3" />
      </button>
    );
  }
  if (m.pending) return <Clock className="size-3" aria-label="Sending" />;
  if (m.read_at) return <CheckCheck className="size-3.5 text-primary" aria-label="Read" />;
  return <Check className="size-3.5" aria-label="Sent" />;
}
