"use client";

import { useCallback, useRef, useState } from "react";
import type { z } from "zod";

import { pageSchema } from "@/features/community/schemas";
import { requestJson } from "@/lib/api/client";
import { publicEnv } from "@/lib/env/public";

type Query = Record<string, string>;

interface Initial<T> {
  results: T[];
  count: number;
}

/** Load-more list over a public paginated endpoint with an optional query (sort, filters); stale replies are dropped. */
export function usePagedList<S extends z.ZodType>(path: string, itemSchema: S, initial: Initial<z.infer<S>>, pageSize: number) {
  type Item = z.infer<S>;
  const [items, setItems] = useState<Item[]>(initial.results);
  const [count, setCount] = useState(initial.count);
  const [query, setQuery] = useState<Query>({});
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const fetchPage = useCallback(
    async (page: number, params: Query) => {
      const ticket = ++latest.current;
      setLoading(true);
      const search = new URLSearchParams({ ...params, page: String(page), page_size: String(pageSize) });
      const result = await requestJson({
        method: "GET", path: `${path}?${search}`, schema: pageSchema(itemSchema), base: publicEnv.NEXT_PUBLIC_API_URL,
      });
      if (ticket !== latest.current) return null;
      setLoading(false);
      return result.ok ? result.data : null;
    },
    [path, itemSchema, pageSize],
  );

  const reload = useCallback(
    async (params: Query) => {
      const data = await fetchPage(1, params);
      if (!data) return;
      setItems(data.results);
      setCount(data.count);
    },
    [fetchPage],
  );

  const applyQuery = (changes: Query) => {
    const next = Object.fromEntries(Object.entries({ ...query, ...changes }).filter(([, value]) => value !== ""));
    setQuery(next);
    void reload(next);
  };

  const loadMore = async () => {
    const data = await fetchPage(Math.floor(items.length / pageSize) + 1, query);
    if (data) setItems((current) => [...current, ...data.results]);
  };

  return { items, count, query, loading, hasMore: items.length < count, applyQuery, refresh: () => reload(query), loadMore };
}
