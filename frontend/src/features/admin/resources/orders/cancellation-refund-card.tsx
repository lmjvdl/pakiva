"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/features/admin/components/ui/card";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { bool, num, record, str } from "@/features/admin/lib/row";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatDateTime, formatToman } from "@/lib/format";

interface CancellationRefundCardProps {
  orderId: string;
  order: Row;
  onChanged: (order: Row) => void;
}

/** Money owed for a cancelled order: the customer's Sheba and, once transferred, the bank's reference. */
export function CancellationRefundCard({ orderId, order, onChanged }: CancellationRefundCardProps) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const cancellation = record(order, "cancellation");
  const refunded = str(cancellation, "refund_status") === "refunded";
  const register = async () => {
    setBusy(true);
    const result = await adminAction("POST", `orders/orders/${orderId}/refund/`, { reference });
    setBusy(false);
    if (result.ok) onChanged(result.data);
  };
  const facts: [string, string][] = [
    ["مبلغ بازپرداخت", formatToman(num(cancellation, "refund_amount"))],
    ["لغو توسط", bool(cancellation, "by_customer") ? "مشتری" : "فروشگاه"],
    ["زمان لغو", formatDateTime(str(cancellation, "created_at"))],
    ["نام گیرنده‌ی سفارش", str(order, "receiver_name")],
    ["نام صاحب حساب", str(cancellation, "refund_holder") || "ثبت نشده"],
  ];
  return (
    <Card title="لغو سفارش و بازپرداخت" actions={<ToneBadge tone={refunded ? "success" : "warning"}>{str(cancellation, "refund_status_label")}</ToneBadge>}>
      <div className="flex flex-col gap-3 text-sm">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-fg-muted">{label}</dt><dd className="font-bold">{value}</dd></div>)}
        </dl>
        <p>شماره شبا: {str(cancellation, "refund_iban") ? <b dir="ltr" className="font-mono select-all">{str(cancellation, "refund_iban")}</b> : <span className="text-fg-muted">مشتری هنوز ثبت نکرده است؛ از صفحه‌ی سفارش خود می‌تواند وارد کند.</span>}</p>
        {str(cancellation, "reason") && <p className="text-fg-muted">دلیل مشتری: {str(cancellation, "reason")}</p>}
        {refunded ? (
          <p>کد پیگیری: <b dir="ltr">{str(cancellation, "refund_reference")}</b> · {formatDateTime(str(cancellation, "refunded_at"))}</p>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); void register(); }} className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-end">
            <label className="flex-1 text-xs text-fg-muted">
              کد پیگیری واریز
              <input dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <Button type="submit" disabled={busy}>ثبت بازپرداخت</Button>
          </form>
        )}
        {!refunded && <p className="text-xs text-fg-muted">پیش از واریز مطمئن شوید شبا به نام ثبت‌کننده‌ی سفارش است. اگر سفارش با درگاه اعتباری پرداخت شده باشد، مبلغ از همان درگاه برمی‌گردد و کد پیگیری لازم نیست.</p>}
      </div>
    </Card>
  );
}
