import Link from "next/link";

import { CartSummary } from "@/features/cart/components/cart-summary";
import { ColorDot } from "@/components/ui/color-dot";
import { FreightContact } from "@/components/ui/freight-contact";
import { MediaImage } from "@/components/ui/media-image";
import { PickupDetails } from "@/features/checkout/components/pickup-panel";
import { OrderReturns } from "@/features/returns/components/order-returns";
import { CancelOrder } from "@/features/orders/components/cancel-order";
import { CancellationCard } from "@/features/orders/components/cancellation-card";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { OrderTimeline } from "@/features/orders/components/order-timeline";
import type { Order } from "@/features/orders/schemas";
import { formatNumber, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";
import { variantLabel } from "@/lib/variant-label";

/** Paid but not handed over yet: the freight cost may still have to be agreed on. */
const AWAITS_FREIGHT = new Set<Order["status"]>(["paid", "processing", "packing"]);

/** Read-only order summary used by the result page and order history. */
export function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{strings.orderNumber}: <b dir="ltr">{order.number}</b></span>
        <OrderStatusBadge order={order} />
      </div>
      <p className="text-sm text-fg-muted">{order.status_message}</p>
      <OrderTimeline order={order} />
      {order.tracking_code && <p className="text-sm">{strings.trackingCode}: <b dir="ltr">{order.tracking_code}</b></p>}
      <ul className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border">
              <MediaImage src={item.image} alt={item.title} sizes="64px" />
            </span>
            <span className="min-w-0 flex-1">
              {item.slug ? (
                <Link href={`/product/${item.slug}`} className="block truncate font-medium hover:text-primary-ink">{item.title}</Link>
              ) : (
                <span className="block truncate font-medium">{item.title}</span>
              )}
              {(item.option_name || item.color_name) && (
                <span className="flex items-center gap-1.5 text-xs text-fg-muted">
                  <ColorDot hex={item.color_hex} />
                  {variantLabel(item.option_name, item.color_name)}
                </span>
              )}
              <span className="text-xs text-fg-muted">{formatNumber(item.quantity)} × {formatToman(item.unit_price)}</span>
            </span>
            <b className="shrink-0">{formatToman(item.line_total)}</b>
          </li>
        ))}
      </ul>
      <CancellationCard order={order} />
      <OrderReturns order={order} />
      {order.pickup ? (
        <div className="rounded-card border border-border bg-surface-raised p-4"><PickupDetails pickup={order.pickup} /></div>
      ) : (
        <p className="text-sm text-fg-muted">{order.province}، {order.city}، {order.address_line}</p>
      )}
      <CartSummary itemsTotal={order.items_total} insuranceTotal={order.insurance_total} discountAmount={order.discount_amount} shippingCost={order.shipping_cost} shippingPayOnDelivery={order.shipping_pay_on_delivery} shippingNeedsCoordination={order.shipping_needs_coordination} total={order.total} />
      {order.shipping_note && (order.shipping_needs_coordination || order.shipping_pay_on_delivery) && <p className="rounded-card bg-primary-soft p-3 text-sm text-primary-ink">{order.shipping_note}</p>}
      {order.shipping_needs_coordination && AWAITS_FREIGHT.has(order.status) && <FreightContact stage="after" />}
      <CancelOrder order={order} />
    </div>
  );
}
