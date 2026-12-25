import Link from "next/link";

import { Card } from "@/features/admin/components/ui/card";
import type { Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { formatDateTime, formatToman } from "@/lib/format";

/** The latest orders, each opening its page. */
export function RecentOrders({ orders, className }: { orders: Row[]; className?: string }) {
  return (
    <Card title="آخرین سفارش‌ها" className={className} actions={<Link href="/admin/orders" className="text-xs font-medium text-primary-ink hover:underline">همه‌ی سفارش‌ها</Link>}>
      {orders.length === 0 ? <p className="py-6 text-center text-sm text-fg-muted">هنوز سفارشی ثبت نشده است.</p> : (
        <ul className="divide-y divide-border">
          {orders.map((order) => (
            <li key={str(order, "id")}>
              <Link href={`/admin/orders/${str(order, "id")}`} className="transition-smooth -mx-2 grid grid-cols-[1fr_auto] gap-x-3 rounded-lg px-2 py-2.5 hover:bg-surface-sunken">
                <span className="truncate text-sm font-bold" dir="ltr">{str(order, "number")}</span>
                <b className="text-sm">{formatToman(num(order, "total"))}</b>
                <span className="text-xs text-fg-muted">{formatDateTime(str(order, "created_at"))}</span>
                <span className="text-end text-xs text-fg-muted">{str(order, "status_label")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
