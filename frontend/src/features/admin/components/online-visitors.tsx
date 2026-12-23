"use client";

import { Users } from "lucide-react";

import { useRealtime } from "@/features/admin/lib/realtime/context";
import { formatNumber } from "@/lib/format";

/** Live count of visitors currently on the storefront, pushed by the server. */
export function OnlineVisitors() {
  const { online } = useRealtime();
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
