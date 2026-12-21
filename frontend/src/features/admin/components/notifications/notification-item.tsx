"use client";

import { Check, Undo2 } from "lucide-react";
import Link from "next/link";

import { CATEGORY_ICONS, SEVERITY_TILE } from "@/features/admin/components/notifications/notification-meta";
import { CATEGORIES, type AppNotification, type NotificationCategory } from "@/features/admin/lib/notifications/api";
import { relativeTime } from "@/features/admin/lib/notifications/relative-time";
import { formatDateTime, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Props {
  item: AppNotification;
  onOpen: (item: AppNotification) => void;
  onToggleRead: (item: AppNotification) => void;
}

const isCategory = (value: string): value is NotificationCategory => (CATEGORIES as readonly string[]).includes(value);

/** One feed row: opens its target page (marking it read) with a separate read/unread toggle. */
export function NotificationItem({ item, onOpen, onToggleRead }: Props) {
  const Icon = CATEGORY_ICONS[isCategory(item.category) ? item.category : "system"];
  const when = relativeTime(item.created_at) ?? formatDateTime(item.created_at);
  return (
    <li className={cn("group relative flex items-start gap-3 rounded-2xl p-3 transition-colors", item.is_read ? "hover:bg-surface-sunken" : "bg-primary-soft/60 hover:bg-primary-soft")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", SEVERITY_TILE[item.severity] ?? SEVERITY_TILE.info)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <Link href={item.url || "/admin"} onClick={() => onOpen(item)} className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          {!item.is_read && <span aria-label="خوانده‌نشده" className="size-2 shrink-0 rounded-full bg-primary" />}
          <b className="truncate text-sm">{item.title}</b>
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs leading-6 text-fg-muted">{item.message}</span>
        <time dateTime={item.created_at} title={formatTime(item.created_at)} className="mt-1 block text-[0.7rem] text-fg-muted">{when}</time>
      </Link>
      <button
        type="button"
        aria-label={item.is_read ? "علامت‌گذاری به‌عنوان خوانده‌نشده" : "علامت‌گذاری به‌عنوان خوانده‌شده"}
        onClick={() => onToggleRead(item)}
        className="shrink-0 rounded-full p-2 text-fg-muted opacity-100 transition-opacity hover:bg-surface hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        {item.is_read ? <Undo2 className="size-4" /> : <Check className="size-4" />}
      </button>
    </li>
  );
}
