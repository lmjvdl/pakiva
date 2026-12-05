"use client";

import { useEffect } from "react";
import { z } from "zod";

import { postJson } from "@/lib/api/client";

const STORAGE_KEY = "visitor-id";
const INTERVAL_MS = 60_000;

/** Random anonymous id kept in localStorage (never tied to an account). */
function visitorId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    const created = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

/** Sends an anonymous heartbeat while the tab is visible so the admin panel can show who is online. */
export function PresenceBeacon() {
  useEffect(() => {
    const id = visitorId();
    const ping = () => {
      if (document.visibilityState === "visible") void postJson("/presence/ping/", { id }, z.null());
    };
    ping();
    const timer = setInterval(ping, INTERVAL_MS);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
  return null;
}
