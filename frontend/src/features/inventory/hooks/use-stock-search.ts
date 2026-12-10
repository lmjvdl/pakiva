"use client";

import { useEffect, useState } from "react";

import { adminList, withQuery, type Row } from "@/features/admin/lib/api";

const SEARCH_DELAY_MS = 250;

interface Options {
  ordering?: string;
  pageSize?: string;
  /** Change to refetch the same query (e.g. after a stock change). */
  version?: number;
}

/** Debounced search over the warehouse list. Previous rows stay on screen while a new search loads. */
export function useStockSearch(query: string, { ordering, pageSize = "20", version = 0 }: Options = {}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      void adminList(withQuery("inventory/stock/", { search: query || undefined, ordering, page_size: pageSize })).then((result) => {
        if (!active) return;
        setLoading(false);
        if (result.ok) setRows(result.data.results);
      });
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, ordering, pageSize, version]);
  return { rows, loading };
}
