"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useRealtime } from "@/features/admin/lib/realtime/context";

const pathOf = (url: string): string => url.split("?")[0] ?? url;

/** A number that grows with every live event of one admin section, so data of that section can be loaded again. */
export function useLiveVersion(section: string): number {
  const { subscribe } = useRealtime();
  const [version, setVersion] = useState(0);
  useEffect(() => subscribe((event) => {
    if (pathOf(event.url) === section) setVersion((current) => current + 1);
  }), [subscribe, section]);
  return version;
}

/** Reload the list on screen when something new arrives in its section. */
export function useLiveReload(reload: () => void): void {
  const { subscribe } = useRealtime();
  const pathname = usePathname();
  useEffect(() => subscribe((event) => {
    if (pathOf(event.url) === pathname) reload();
  }), [subscribe, pathname, reload]);
}
