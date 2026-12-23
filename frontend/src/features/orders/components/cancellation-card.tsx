import { Banknote } from "lucide-react";

import type { Order } from "@/features/orders/schemas";
import { RefundAccountForm } from "@/features/refund-account/components/refund-account-form";
import { formatDay, formatToman } from "@/lib/format";

/** Refund of a cancelled paid order: how much, where to, and whether it was sent; the account can be fixed until then. */
export function CancellationCard({ order }: { order: Order }) {
  const { cancellation } = order;
  if (!cancellation) return null;
  const refunded = cancellation.refund_status === "refunded";
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
      <h2 className="flex items-center gap-2 font-bold"><Banknote aria-hidden className="size-5 text-primary-ink" />بازگشت وجه سفارش لغو‌شده</h2>
      <dl className="grid gap-2">
        <div className="flex justify-between gap-3"><dt className="text-fg-muted">مبلغ</dt><dd className="font-bold">{formatToman(cancellation.refund_amount)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-fg-muted">وضعیت</dt><dd className="font-bold">{cancellation.refund_status_label}</dd></div>
        {cancellation.refund_iban && <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-fg-muted">شبا ({cancellation.refund_holder})</dt><dd dir="ltr" className="font-mono text-xs">{cancellation.refund_iban}</dd></div>}
        {refunded && cancellation.refunded_at && <div className="flex justify-between gap-3"><dt className="text-fg-muted">تاریخ واریز</dt><dd>{formatDay(cancellation.refunded_at)}</dd></div>}
        {refunded && cancellation.refund_reference && <div className="flex justify-between gap-3"><dt className="text-fg-muted">کد پیگیری</dt><dd dir="ltr">{cancellation.refund_reference}</dd></div>}
      </dl>
      {!refunded && (
        <details open={!cancellation.refund_iban} className="border-t border-border pt-3 [&[open]>summary]:mb-3">
          <summary className="min-h-8 cursor-pointer font-medium text-primary-ink">{cancellation.refund_iban ? "شماره شبا اشتباه است؟" : "برای بازگشت وجه، شماره شبا را ثبت کنید"}</summary>
          <RefundAccountForm key={cancellation.refund_iban} path={`/shop/orders/${order.number}/refund-account/`} iban={cancellation.refund_iban} holder={cancellation.refund_holder} />
        </details>
      )}
    </section>
  );
}
