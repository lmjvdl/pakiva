import { CheckCircle2, XCircle } from "lucide-react";

import { OrderThumbs } from "@/features/orders/components/order-thumbs";
import type { Order } from "@/features/orders/schemas";
import { cn } from "@/lib/cn";
import { formatDateTime, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";

const Fact = ({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) => (
  <div className="flex flex-col gap-0.5 rounded-xl bg-surface-sunken p-3">
    <dt className="text-xs text-fg-muted">{label}</dt>
    <dd dir={ltr ? "ltr" : undefined} className={cn("text-sm font-bold", ltr && "text-start")}>{value}</dd>
  </div>
);

/** Payment outcome banner: clear verdict, the key facts and the purchased products. */
export function OrderResultHero({ order, failed }: { order: Order; failed: boolean }) {
  const Icon = failed ? XCircle : CheckCircle2;
  return (
    <section className="animate-fade-up flex flex-col gap-5 overflow-hidden rounded-card border border-border bg-surface-raised p-5 text-center sm:p-8">
      <div className="flex flex-col items-center gap-3">
        <span className={cn("grid size-24 place-items-center rounded-full", failed ? "bg-danger/15 text-danger" : "bg-success/15 text-success")}>
          <Icon className="size-14" strokeWidth={1.5} aria-hidden />
        </span>
        <h1 className="text-xl font-black">{order.status_message}</h1>
      </div>
      <dl className="grid grid-cols-1 gap-2 text-start sm:grid-cols-3">
        <Fact label={strings.orderNumber} value={order.number} ltr />
        <Fact label="مبلغ سفارش" value={formatToman(order.total)} />
        <Fact label="تاریخ ثبت" value={formatDateTime(order.created_at)} />
      </dl>
      <div className="flex justify-center overflow-x-auto pb-1">
        <OrderThumbs items={order.items} max={5} size="lg" />
      </div>
    </section>
  );
}
