"use client";

import { useEffect, useState } from "react";

import { notify } from "@/lib/api/client";
import { adminGet, withQuery, type Row } from "@/features/admin/lib/api";

/** Fetch a single admin JSON object (e.g. a report) and refetch when the URL or `version` changes; a null path fetches nothing. */
export function useAdminRow(path: string | null, params: Record<string, string | undefined> = {}, version = 0) {
  const url = path === null ? "" : withQuery(path, params);
  const [state, setState] = useState<{ url: string; data: Row | null }>({ url: "", data: null });
  useEffect(() => {
    if (url === "") return;
    let active = true;
    void adminGet(url).then((result) => {
      if (!active) return;
      setState({ url, data: result.ok ? result.data : null });
      if (!result.ok) notify(result);
    });
    return () => {
      active = false;
    };
  }, [url, version]);
  return { data: state.data, loading: state.url !== url };
}
