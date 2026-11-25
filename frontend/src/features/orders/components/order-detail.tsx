import { CartSummary } from "@/features/cart/components/cart-summary";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import type { Order } from "@/features/orders/schemas";
import { formatNumber, formatRial } from "@/lib/format";
import { strings } from "@/lib/strings";

/** Read-only order summary used by the result page and order history. */
export function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{strings.orderNumber}: <b dir="ltr">{order.number}</b></span>
        <OrderStatusBadge order={order} />
      </div>
      {order.tracking_code && <p className="text-sm">{strings.trackingCode}: <b dir="ltr">{order.tracking_code}</b></p>}
      <ul className="divide-y divide-border rounded-card border border-border bg-surface-raised">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span className="min-w-0">
              <span className="block truncate">{item.title}</span>
              <span className="text-xs text-fg-muted">{strings.quantity}: {formatNumber(item.quantity)}</span>
            </span>
            <span className="shrink-0">{formatRial(item.line_total)}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-fg-muted">{order.province}، {order.city}، {order.address_line}</p>
      <CartSummary itemsTotal={order.items_total} insuranceTotal={order.insurance_total} shippingCost={order.shipping_cost} total={order.total} />
    </div>
  );
}
