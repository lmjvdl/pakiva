"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { z } from "zod";

import {
  isLiveEventKey,
  ZERO_COUNTS,
  type LiveCounts,
  type LiveEvent,
} from "@/features/admin/lib/realtime/events";
import { playEventSound } from "@/features/admin/lib/realtime/sound";
import {
  fetchInitialCounts,
  fetchRealtimeTicket,
  realtimeSocketUrl,
} from "@/features/admin/lib/realtime/socket";

const MAX_RECONNECT_DELAY_MS = 30_000;

const incomingEventSchema = z.object({
  key: z.string(),
  message: z.string(),
  title: z.string(),
  url: z.string(),
  sound: z.string(),
});

interface RealtimeState {
  counts: LiveCounts;
  events: LiveEvent[];
  dismiss: (id: string) => void;
}

const RealtimeContext = createContext<RealtimeState>({
  counts: ZERO_COUNTS,
  events: [],
  dismiss: () => undefined,
});

/** Live admin notifications: seeds counts from the overview report (re-seeded on every navigation so answered items drop off), then keeps them (and a toast queue)
 * in sync over a single shared WebSocket for the whole panel session. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [counts, setCounts] = useState<LiveCounts>(ZERO_COUNTS);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const attemptRef = useRef(0);
  const stoppedRef = useRef(false);

  const dismiss = useCallback(
    (id: string) =>
      setEvents((current) => current.filter((event) => event.id !== id)),
    [],
  );

  useEffect(() => {
    let active = true;
    fetchInitialCounts().then((live) => {
      if (!active || !live) return;
      setCounts((current) => {
        const next = { ...current };
        for (const key of Object.keys(next) as (keyof LiveCounts)[]) {
          if (typeof live[key] === "number") next[key] = live[key];
        }
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    stoppedRef.current = false;

    const connect = async () => {
      const ticket = await fetchRealtimeTicket();
      if (stoppedRef.current || !ticket) return;
      const socket = new WebSocket(realtimeSocketUrl(ticket));
      socketRef.current = socket;

      socket.onopen = () => {
        attemptRef.current = 0;
      };

      socket.onmessage = (raw) => {
        const parsed = incomingEventSchema.safeParse(
          JSON.parse(raw.data as string),
        );
        if (!parsed.success || !isLiveEventKey(parsed.data.key)) return;
        const { key, message, title, url, sound } = parsed.data;
        setCounts((current) => ({ ...current, [key]: current[key] + 1 }));
        const id = `${key}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setEvents((current) => [
          ...current,
          { id, key, title, message, url, sound: sound as LiveEvent["sound"] },
        ]);
        playEventSound(sound as LiveEvent["sound"]);
      };

      socket.onclose = () => {
        if (stoppedRef.current) return;
        const delay = Math.min(
          1000 * 2 ** attemptRef.current,
          MAX_RECONNECT_DELAY_MS,
        );
        attemptRef.current += 1;
        setTimeout(connect, delay);
      };
    };

    void connect();
    return () => {
      stoppedRef.current = true;
      socketRef.current?.close();
    };
  }, []);

  return (
    <RealtimeContext.Provider value={{ counts, events, dismiss }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export const useRealtime = (): RealtimeState => useContext(RealtimeContext);
