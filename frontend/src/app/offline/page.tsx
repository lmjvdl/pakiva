import type { Metadata } from "next";

import { OfflineActions } from "@/features/pwa/offline-actions";

export const metadata: Metadata = { title: "آفلاین", robots: { index: false } };

/** Precached by the service worker and shown when a page is neither reachable nor cached. */
export default function OfflinePage() {
  return (
    <main className="page-container flex min-h-dvh flex-col items-center justify-center gap-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- must render without the image optimizer while offline */}
      <img src="/brand/logo-256.png" alt="" width={96} height={96} />
      <h1 className="text-xl font-bold">اتصال اینترنت برقرار نیست</h1>
      <p className="text-fg-muted max-w-sm text-sm leading-7">
        به نظر می‌رسد آفلاین هستید. صفحاتی که قبلاً دیده‌اید همچنان در دسترس‌اند؛ برای ادامه خرید دوباره به اینترنت متصل شوید.
      </p>
      <OfflineActions />
    </main>
  );
}
