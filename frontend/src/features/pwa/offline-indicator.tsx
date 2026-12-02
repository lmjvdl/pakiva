"use client";

import { WifiOff } from "lucide-react";

import { useOnlineStatus } from "@/features/pwa/use-online-status";

/** Slim strip telling the visitor they are offline and viewing saved content. */
export function OfflineIndicator() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div
      role="status"
      className="bg-warning text-primary-fg fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 pt-[env(safe-area-inset-top)] pb-1 text-xs font-medium"
    >
      <WifiOff className="size-3.5" />
      آفلاین هستید؛ محتوای ذخیره‌شده نمایش داده می‌شود.
    </div>
  );
}
