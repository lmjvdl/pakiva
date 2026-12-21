import { formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { ReactNode } from "react";

interface CartSummaryProps {
  itemsTotal: number;
  insuranceTotal: number;
  /** Toman taken off by a discount code; the row is hidden at zero. */
  discountAmount?: number;
  /** Toman commission of the chosen payment gateway added to the goods price; hidden at zero. */
  gatewayFee?: number;
  /** undefined: no address yet; null: the price could not be fetched. */
  shippingCost?: number | null;
  /** The carrier fee is paid to the courier at delivery and is not part of the total. */
  shippingPayOnDelivery?: boolean;
  /** The freight cost is agreed by phone after the order, so no amount is shown. */
  shippingNeedsCoordination?: boolean;
  total: number;
  action?: ReactNode;
}

function ShippingValue({ cost, payOnDelivery, needsCoordination }: { cost: number | null | undefined; payOnDelivery: boolean; needsCoordination: boolean }) {
  if (needsCoordination) return <span className="text-xs font-medium text-primary-ink">{strings.shippingCoordinated}</span>;
  if (payOnDelivery) return <span className="text-xs font-medium text-primary-ink">{strings.payOnDelivery}</span>;
  if (cost === undefined) return <span className="text-xs text-fg-muted">{strings.shippingAtCheckout}</span>;
  if (cost === null) return <span className="text-xs text-fg-muted">{strings.shippingPending}</span>;
  return <span>{cost === 0 ? strings.free : formatToman(cost)}</span>;
}

/** Totals card shared by cart and checkout. */
export function CartSummary({ itemsTotal, insuranceTotal, discountAmount = 0, gatewayFee = 0, shippingCost, shippingPayOnDelivery = false, shippingNeedsCoordination = false, total, action }: CartSummaryProps) {
  const row = "flex items-center justify-between text-sm";
  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4">
      <div className={row}><span className="text-fg-muted">{strings.itemsTotal}</span><span>{formatToman(itemsTotal)}</span></div>
      <div className={row}><span className="text-fg-muted">{strings.insuranceTotal}</span><span>{formatToman(insuranceTotal)}</span></div>
      {discountAmount > 0 && (
        <div className={row}><span className="text-fg-muted">{strings.discountAmount}</span><span className="text-success">−{formatToman(discountAmount)}</span></div>
      )}
      {gatewayFee > 0 && (
        <div className={row}><span className="text-fg-muted">{strings.gatewayFee}</span><span>{formatToman(gatewayFee)}</span></div>
      )}
      <div className={row}>
        <span className="text-fg-muted">{strings.shipping}</span>
        <ShippingValue cost={shippingCost} payOnDelivery={shippingPayOnDelivery} needsCoordination={shippingNeedsCoordination} />
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 font-bold">
        <span>{strings.payable}</span><span>{formatToman(total)}</span>
      </div>
      {action}
    </div>
  );
}
