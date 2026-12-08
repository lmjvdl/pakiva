"use client";

import { useCallback, useEffect, useState } from "react";
import type { z } from "zod";

import { requestJson } from "@/lib/api/client";

export type PrivateState<T> = { status: "loading" } | { status: "guest" } | { status: "error"; message: string } | { status: "ready"; data: T };

const UNAUTHENTICATED = [401, 403];

/** Load a signed-in-only resource through the BFF; a 401/403 means the visitor is a guest. */
export function usePrivateData<T extends z.ZodType>(path: string, schema: T) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<PrivateState<z.infer<T>>>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void requestJson({ method: "GET", path, schema }).then((result) => {
      if (!active) return;
      if (result.ok) setState({ status: "ready", data: result.data });
      else setState(UNAUTHENTICATED.includes(result.status) ? { status: "guest" } : { status: "error", message: result.message });
    });
    return () => {
      active = false;
    };
  }, [path, schema, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { state, reload };
}
