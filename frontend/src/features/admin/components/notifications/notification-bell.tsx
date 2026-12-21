"use client";

import { Bell } from "lucide-react";
import { useState } from "react";

import { NotificationCenter } from "@/features/admin/components/notifications/notification-center";
import { useNotifications } from "@/features/admin/lib/notifications/context";
import { toPersianDigits } from "@/lib/format";

const MAX_BADGE = 99;

/** Header bell with the unread badge; opens the notification centre. */
export function NotificationBell() {
  const { unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const label = unread > 0 ? `اعلان‌ها، ${toPersianDigits(String(unread))} خوانده‌نشده` : "اعلان‌ها";
  return (
    <>
      <button type="button" aria-label={label} aria-haspopup="dialog" onClick={() => setOpen(true)} className="relative grid size-10 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-sunken hover:text-fg">
        <Bell className="size-5" />
        {unread > 0 && (
          <span key={unread} className="animate-fade-up absolute -top-0.5 -end-0.5 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[0.65rem] font-bold leading-5 text-danger-fg">
            {unread > MAX_BADGE ? `+${toPersianDigits(String(MAX_BADGE))}` : toPersianDigits(String(unread))}
          </span>
        )}
      </button>
      <NotificationCenter open={open} onClose={() => setOpen(false)} />
    </>
  );
}
