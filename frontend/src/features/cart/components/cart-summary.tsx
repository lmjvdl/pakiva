import { formatRial } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { ReactNode } from "react";

interface CartSummaryProps {
  itemsTotal: number;
  insuranceTotal: number;
  shippingCost?: number;
  total: number;
  action?: ReactNode;
}

/** Totals card shared by cart and checkout. */
export function CartSummary({ itemsTotal, insuranceTotal, shippingCost, total, action }: CartSummaryProps) {
  const row = "flex items-center justify-between text-sm";
  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <div className={row}><span className="text-fg-muted">{strings.itemsTotal}</span><span>{formatRial(itemsTotal)}</span></div>
      <div className={row}><span className="text-fg-muted">{strings.insuranceTotal}</span><span>{formatRial(insuranceTotal)}</span></div>
      <div className={row}>
        <span className="text-fg-muted">{strings.shipping}</span>
        {shippingCost === undefined ? <span className="text-xs text-fg-muted">{strings.shippingAtCheckout}</span> : <span>{shippingCost === 0 ? strings.free : formatRial(shippingCost)}</span>}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 font-bold">
        <span>{strings.payable}</span><span>{formatRial(total)}</span>
      </div>
      {action}
    </div>
  );
}
