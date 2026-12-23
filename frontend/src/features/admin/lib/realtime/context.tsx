"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { z } from "zod";

import { summarySchema, type NotificationSummary } from "@/features/admin/lib/notifications/api";
import { openLiveConnection, type LiveConnection } from "@/features/admin/lib/realtime/connection";
import { isLiveEventKey, LIVE_EVENT_KEYS, ZERO_COUNTS, type LiveCounts, type LiveEvent } from "@/features/admin/lib/realtime/events";
import { playEventSound } from "@/features/admin/lib/realtime/sound";

const eventSchema = z.object({
  type: z.literal("event"),
  key: z.string(),
  message: z.string(),
  title: z.string(),
  url: z.string(),
  sound: z.string(),
  id: z.number().nullable().optional(),
  created_at: z.string().nullable().optional(),
  category: z.string().optional(),
  severity: z.string().optional(),
});

const snapshotSchema = z.object({
  type: z.literal("snapshot"),
  /** Null for staff who may not see it. */
  online: z.number().nullable(),
  counts: z.record(z.string(), z.number()),
  notifications: summarySchema,
});

const messageSchema = z.discriminatedUnion("type", [eventSchema, snapshotSchema]);

export type IncomingEvent = z.infer<typeof eventSchema>;
type Listener = (event: IncomingEvent) => void;

interface RealtimeState {
  /** Badges of the sidebar. */
  counts: LiveCounts;
  /** Every live number the server sends, or null before the first snapshot. */
  snapshot: Record<string, number> | null;
  /** Visitors on the storefront now; null when unknown or not permitted. */
  online: number | null;
  notifications: NotificationSummary | null;
  events: LiveEvent[];
  dismiss: (id: string) => void;
  /** Listen to every raw event (used by the notification centre and open lists); returns the unsubscribe function. */
  subscribe: (listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeState>({
  counts: ZERO_COUNTS, snapshot: null, online: null, notifications: null, events: [], dismiss: () => undefined, subscribe: () => () => undefined,
});

const badgeCounts = (snapshot: Record<string, number> | null): LiveCounts =>
  snapshot ? { ...ZERO_COUNTS, ...Object.fromEntries(LIVE_EVENT_KEYS.map((key) => [key, snapshot[key] ?? 0])) } : ZERO_COUNTS;

/**
 * Everything live in the admin panel over a single WebSocket: the numbers (badges, visitors, unread notifications) arrive as
 * snapshots every few seconds and again after each navigation, new events in between; no screen polls an API.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [snapshot, setSnapshot] = useState<Record<string, number> | null>(null);
  const [online, setOnline] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<NotificationSummary | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const connection = useRef<LiveConnection | null>(null);
  const listeners = useRef(new Set<Listener>());

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const dismiss = useCallback((id: string) => setEvents((current) => current.filter((event) => event.id !== id)), []);

  useEffect(() => {
    const receive = (data: unknown) => {
      const parsed = messageSchema.safeParse(data);
      if (!parsed.success) return;
      const message = parsed.data;
      if (message.type === "snapshot") {
        setSnapshot(message.counts);
        setOnline(message.online);
        setNotifications(message.notifications);
        return;
      }
      const { key, title, url } = message;
      const sound = message.sound as LiveEvent["sound"];
      if (isLiveEventKey(key)) setSnapshot((current) => ({ ...current, [key]: (current?.[key] ?? 0) + 1 }));
      listeners.current.forEach((listener) => listener(message));
      const id = `${key}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setEvents((current) => [...current, { id, key, title, message: message.message, url, sound }]);
      playEventSound(sound);
    };
    connection.current = openLiveConnection(receive);
    return () => connection.current?.close();
  }, []);

  useEffect(() => connection.current?.refresh(), [pathname]);

  const value = useMemo(
    () => ({ counts: badgeCounts(snapshot), snapshot, online, notifications, events, dismiss, subscribe }),
    [snapshot, online, notifications, events, dismiss, subscribe],
  );
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export const useRealtime = (): RealtimeState => useContext(RealtimeContext);
