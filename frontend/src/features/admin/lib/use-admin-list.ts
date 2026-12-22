"use client";

import { useCallback, useEffect, useState } from "react";

import { notify } from "@/lib/api/client";
import { adminList, withQuery, type ListData } from "@/features/admin/lib/api";
import { leaveMissingPage } from "@/features/admin/lib/list-url";

interface State {
  url: string;
  version: number;
  data: ListData | null;
}

/** Fetch a (paginated or plain) admin list; refetches when the URL changes or `reload` is called. */
export function useAdminList(path: string, params: Record<string, string | undefined>) {
  const url = withQuery(path, params);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<State>({ url: "", version: -1, data: null });

  useEffect(() => {
    let active = true;
    void adminList(url).then((result) => {
      if (!active) return;
      if (!result.ok && result.status === 404 && leaveMissingPage(url)) return;
      setState({ url, version, data: result.ok ? result.data : null });
      if (!result.ok) notify(result);
    });
    return () => {
      active = false;
    };
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { rows: state.data?.results ?? [], count: state.data?.count ?? 0, loading: state.url !== url || state.version !== version, reload };
}
