"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useRealtime } from "@/features/admin/lib/realtime/context";
import {
  fetchSummary,
  markAllRead as apiMarkAllRead,
  markRead as apiMarkRead,
  markUnread as apiMarkUnread,
  type NotificationCategory,
  type NotificationSummary,
} from "@/features/admin/lib/notifications/api";

interface NotificationsState {
  unread: number;
  byCategory: Record<string, number>;
  /** Bumps whenever the feed changed (live event or a read-state change) so open lists refetch. */
  revision: number;
  markRead: (ids: number[]) => Promise<void>;
  markUnread: (ids: number[]) => Promise<void>;
  markAllRead: (category: NotificationCategory | "") => Promise<void>;
}

const EMPTY: NotificationSummary = { unread: 0, by_category: {} };

const NotificationsContext = createContext<NotificationsState>({
  unread: 0,
  byCategory: {},
  revision: 0,
  markRead: async () => undefined,
  markUnread: async () => undefined,
  markAllRead: async () => undefined,
});

/** Unread counter + read-state actions of the admin notification centre, kept live by the realtime socket. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { subscribe } = useRealtime();
  const [summary, setSummary] = useState<NotificationSummary>(EMPTY);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchSummary().then((result) => {
      if (active && result.ok) setSummary(result.data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () =>
      subscribe((event) => {
        if (event.id == null) return;
        const category = event.category ?? "system";
        setSummary((current) => ({
          unread: current.unread + 1,
          by_category: { ...current.by_category, [category]: (current.by_category[category] ?? 0) + 1 },
        }));
        setRevision((value) => value + 1);
      }),
    [subscribe],
  );

  const apply = useCallback((next: NotificationSummary | null) => {
    if (next) setSummary(next);
    setRevision((value) => value + 1);
  }, []);

  const value = useMemo<NotificationsState>(
    () => ({
      unread: summary.unread,
      byCategory: summary.by_category,
      revision,
      markRead: async (ids) => apply(await apiMarkRead(ids)),
      markUnread: async (ids) => apply(await apiMarkUnread(ids)),
      markAllRead: async (category) => apply(await apiMarkAllRead(category)),
    }),
    [summary, revision, apply],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export const useNotifications = (): NotificationsState => useContext(NotificationsContext);
