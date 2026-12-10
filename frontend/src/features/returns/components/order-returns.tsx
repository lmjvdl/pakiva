import Link from "next/link";
import { Undo2 } from "lucide-react";

import { ReturnStatusBadge } from "@/features/returns/components/return-status-badge";
import { returnStatusSchema } from "@/features/returns/schemas";
import type { Order } from "@/features/orders/schemas";
import { formatDay } from "@/lib/format";

const SHOWN_STATUSES = new Set(["shipped", "delivered"]);

/** Return block of the order page: whether a return is possible, until when, and the requests already opened. */
export function OrderReturns({ order }: { order: Order }) {
  const { return_info: info, returns } = order;
  if (!SHOWN_STATUSES.has(order.status) && returns.length === 0) return null;
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
      <h2 className="flex items-center gap-2 font-bold"><Undo2 className="size-5 text-primary" aria-hidden />مرجوعی کالا</h2>
      <p className="text-fg-muted">
        {info.message}
        {info.eligible && info.deadline && <> مهلت: تا <b className="text-fg">{formatDay(info.deadline)}</b></>}
      </p>
      {info.eligible && (
        <Link href={`/orders/${order.number}/return`} className="transition-smooth w-fit rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-fg hover:bg-primary-strong">
          ثبت درخواست مرجوعی
        </Link>
      )}
      {returns.length > 0 && (
        <ul className="flex flex-col gap-2">
          {returns.map((item) => (
            <li key={item.number}>
              <Link href={`/returns/${item.number}`} className="transition-smooth flex items-center justify-between gap-3 rounded-xl border border-border p-3 hover:shadow-card">
                <span className="flex flex-col text-xs"><b dir="ltr" className="text-start text-sm">{item.number}</b>{formatDay(item.created_at)}</span>
                <ReturnStatusBadge status={returnStatusSchema.catch("requested").parse(item.status)} label={item.status_label} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
