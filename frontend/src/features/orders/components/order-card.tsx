import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { OrderThumbs } from "@/features/orders/components/order-thumbs";
import type { Order } from "@/features/orders/schemas";
import { formatDay, formatNumber, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";

const summary = (items: Order["items"]): string => {
  const [first] = items;
  if (!first) return "";
  return items.length > 1 ? `${first.title} و ${formatNumber(items.length - 1)} کالای دیگر` : first.title;
};

/** One order in the history list: photos, summary, total and a clear way in. */
export function OrderCard({ order }: { order: Order }) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Link
      href={`/orders/${order.number}`}
      className="transition-smooth group flex flex-col gap-4 rounded-card border border-border bg-surface-raised p-4 hover:-translate-y-0.5 hover:shadow-card sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5 text-xs text-fg-muted">
          <span>
            {strings.orderNumber}: <b dir="ltr" className="text-sm text-fg">{order.number}</b>
          </span>
          <time dateTime={order.created_at}>{formatDay(order.created_at)}</time>
        </div>
        <OrderStatusBadge order={order} />
      </div>
      <OrderThumbs items={order.items} />
      <p className="line-clamp-1 text-sm text-fg-muted">{summary(order.items)}</p>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="flex flex-col text-xs text-fg-muted">
          {formatNumber(count)} عدد کالا
          <b className="text-base text-fg">{formatToman(order.total)}</b>
        </span>
        <span className="flex items-center gap-1 text-sm font-medium text-primary-ink">
          مشاهده جزئیات
          <ChevronLeft className="transition-smooth size-4 group-hover:-translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
