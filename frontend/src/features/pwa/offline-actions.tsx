"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Retry / home actions for the offline fallback page. */
export function OfflineActions() {
  return (
    <div className="flex gap-3">
      <Button onClick={() => window.location.reload()}>تلاش دوباره</Button>
      <Link href="/" className="transition-smooth bg-primary-soft text-primary-ink inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium">
        صفحه اصلی
      </Link>
    </div>
  );
}
