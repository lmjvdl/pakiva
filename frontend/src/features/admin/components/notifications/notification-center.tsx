"use client";

import { BellOff, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Modal } from "@/features/admin/components/ui/modal";
import { NotificationItem } from "@/features/admin/components/notifications/notification-item";
import { useNotificationFeed } from "@/features/admin/components/notifications/use-notification-feed";
import { useCan } from "@/features/admin/lib/access-context";
import { CATEGORY_LABELS, visibleCategories, type AppNotification, type NotificationCategory } from "@/features/admin/lib/notifications/api";
import { useNotifications } from "@/features/admin/lib/notifications/context";
import { dayLabel } from "@/features/admin/lib/notifications/relative-time";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

const chip = (active: boolean) =>
  cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", active ? "border-primary bg-primary text-primary-fg" : "border-border text-fg-muted hover:bg-surface-sunken");

function groupByDay(items: AppNotification[]): [string, AppNotification[]][] {
  const groups = new Map<string, AppNotification[]>();
  for (const item of items) {
    const label = dayLabel(item.created_at);
    groups.set(label, [...(groups.get(label) ?? []), item]);
  }
  return [...groups.entries()];
}

/** The in-app notification centre: unread/all tabs, category filter, day-grouped live feed. */
export function NotificationCenter({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { unread, byCategory, markRead, markUnread, markAllRead } = useNotifications();
  const [category, setCategory] = useState<NotificationCategory | "">("");
  const can = useCan();
  const categories = useMemo(() => visibleCategories(can), [can]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { items, hasMore, loading, loadMore } = useNotificationFeed(open, category, unreadOnly);
  const groups = useMemo(() => groupByDay(items), [items]);

  const openItem = (item: AppNotification) => {
    if (!item.is_read) void markRead([item.id]);
    onClose();
    router.push(item.url || "/admin");
  };

  return (
    <Modal open={open} onClose={onClose} title="اعلان‌ها">
      <div className="-m-5 flex max-h-[75dvh] flex-col">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <div role="tablist" className="flex gap-1 rounded-full bg-surface-sunken p-1 text-xs">
              <button role="tab" aria-selected={!unreadOnly} type="button" onClick={() => setUnreadOnly(false)} className={cn("rounded-full px-3 py-1.5", !unreadOnly && "bg-surface-raised font-bold shadow-card")}>همه</button>
              <button role="tab" aria-selected={unreadOnly} type="button" onClick={() => setUnreadOnly(true)} className={cn("rounded-full px-3 py-1.5", unreadOnly && "bg-surface-raised font-bold shadow-card")}>
                خوانده‌نشده{unread > 0 && ` (${toPersianDigits(String(unread))})`}
              </button>
            </div>
            <button type="button" disabled={unread === 0} onClick={() => void markAllRead(category)} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-primary-ink hover:bg-primary-soft disabled:opacity-40">
              <CheckCheck className="size-4" aria-hidden /> خواندن همه
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => setCategory("")} className={chip(category === "")}>همه</button>
            {categories.map((value) => (
              <button key={value} type="button" onClick={() => setCategory(value)} className={chip(category === value)}>
                {CATEGORY_LABELS[value]}
                {(byCategory[value] ?? 0) > 0 && <span className="ms-1.5 opacity-80">{toPersianDigits(String(byCategory[value]))}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-48 flex-1 overflow-y-auto p-3">
          {items.length === 0 && !loading && (
            <div className="grid place-items-center gap-2 py-12 text-center text-fg-muted">
              <BellOff className="size-10" aria-hidden />
              <p className="text-sm">{unreadOnly ? "اعلان خوانده‌نشده‌ای ندارید." : "هنوز اعلانی دریافت نشده است."}</p>
            </div>
          )}
          {groups.map(([label, rows]) => (
            <section key={label} className="mb-3">
              <h3 className="px-2 pb-1 text-xs font-bold text-fg-muted">{label}</h3>
              <ul className="space-y-1">
                {rows.map((item) => (
                  <NotificationItem key={item.id} item={item} onOpen={openItem} onToggleRead={(row) => void (row.is_read ? markUnread([row.id]) : markRead([row.id]))} />
                ))}
              </ul>
            </section>
          ))}
          {hasMore && (
            <button type="button" disabled={loading} onClick={() => void loadMore()} className="mt-1 w-full rounded-2xl border border-border py-2.5 text-sm hover:bg-surface-sunken disabled:opacity-50">
              نمایش اعلان‌های قدیمی‌تر
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
