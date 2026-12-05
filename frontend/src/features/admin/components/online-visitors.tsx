"use client";

import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { formatNumber } from "@/lib/format";
import { adminGetAny } from "@/features/admin/lib/api";

const REFRESH_MS = 30_000;
const schema = z.object({ online: z.number() });

/** Live count of visitors currently on the storefront (refreshes every 30 seconds). */
export function OnlineVisitors() {
  const [online, setOnline] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const load = () => void adminGetAny("presence/", schema).then((result) => active && result.ok && setOnline(result.data.online));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  if (online === null) return null;
  return (
    <span title="کاربران آنلاین سایت" className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary-ink">
      <span aria-hidden className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-success" />
      </span>
      <Users aria-hidden className="size-3.5" />
      <span className="tabular-nums">{formatNumber(online)}</span>
      <span className="max-sm:sr-only">آنلاین</span>
    </span>
  );
}
