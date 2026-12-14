"use client";

import { useEffect, useState } from "react";
import type { z } from "zod";

import { adminGetAny } from "@/features/admin/lib/api";

/** Load one read-only report; `path` null means "not ready to load". */
export function useReport<T extends z.ZodType>(path: string | null, schema: T): { data: z.infer<T> | null; loading: boolean } {
  const [state, setState] = useState<{ path: string | null; data: z.infer<T> | null }>({ path: null, data: null });
  useEffect(() => {
    if (path === null) return;
    let live = true;
    void adminGetAny(path, schema).then((result) => live && setState({ path, data: result.ok ? result.data : null }));
    return () => {
      live = false;
    };
  }, [path, schema]);
  return { data: state.path === path ? state.data : null, loading: path !== null && state.path !== path };
}
