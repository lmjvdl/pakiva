"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchNotifications, type AppNotification, type NotificationCategory } from "@/features/admin/lib/notifications/api";
import { useNotifications } from "@/features/admin/lib/notifications/context";

/** Paged feed for the open centre; refetches the first page on any feed change and appends further pages on demand. */
export function useNotificationFeed(open: boolean, category: NotificationCategory | "", unreadOnly: boolean) {
  const { revision } = useNotifications();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void fetchNotifications({ category, unreadOnly, page: 1 }).then((result) => {
      if (!active) return;
      setLoaded(true);
      if (!result.ok) return;
      setItems(result.data.results);
      setHasMore(result.data.next !== null);
      setPage(1);
    });
    return () => {
      active = false;
    };
  }, [open, category, unreadOnly, revision]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    const result = await fetchNotifications({ category, unreadOnly, page: page + 1 });
    setLoadingMore(false);
    if (!result.ok) return;
    setItems((current) => [...current, ...result.data.results.filter((row) => !current.some((known) => known.id === row.id))]);
    setHasMore(result.data.next !== null);
    setPage((value) => value + 1);
  }, [category, unreadOnly, page]);

  return { items, hasMore, loading: !loaded || loadingMore, loadMore };
}
