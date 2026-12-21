"use client";

import { useEffect, useState } from "react";

const TICK_MS = 1000;

/** Milliseconds until `endsAt`, ticking each second. Null until mounted so server and client markup match. */
export function useTimeLeft(endsAt: string): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = new Date(endsAt).getTime();
    const update = () => setLeft(Math.max(0, end - Date.now()));
    update();
    const timer = setInterval(update, TICK_MS);
    return () => clearInterval(timer);
  }, [endsAt]);
  return left;
}
