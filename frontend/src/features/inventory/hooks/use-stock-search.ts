"use client";

import { useEffect, useState } from "react";

import { adminList, withQuery, type Row } from "@/features/admin/lib/api";

const SEARCH_DELAY_MS = 250;

interface Options {
  ordering?: string;
  pageSize?: string;
  /** Other params of the list, e.g. its category and filters. */
  filters?: Record<string, string>;
  /** Change to refetch the same query (e.g. after a stock change). */
  version?: number;
}

/** Debounced search over the warehouse list. Previous rows stay on screen while a new search loads. */
export function useStockSearch(query: string, { ordering, pageSize = "20", filters, version = 0 }: Options = {}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const url = withQuery("inventory/stock/", { ...filters, search: query || undefined, ordering, page_size: pageSize });
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      void adminList(url).then((result) => {
        if (!active) return;
        setLoading(false);
        if (!result.ok) return;
        setRows(result.data.results);
        setCount(result.data.count);
      });
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [url, version]);
  return { rows, count, loading };
}
