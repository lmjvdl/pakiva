import { cn } from "@/lib/cn";
import type { Order } from "@/features/orders/schemas";

const tones: Record<Order["status"], string> = {
  pending_payment: "bg-warning/20 text-fg",
  paid: "bg-success/20 text-fg",
  processing: "bg-primary-soft text-primary-ink",
  packing: "bg-primary-soft text-primary-ink",
  shipped: "bg-primary-soft text-primary-ink",
  delivered: "bg-success/20 text-fg",
  cancelled: "bg-danger/15 text-danger",
};

export function OrderStatusBadge({ order }: { order: Pick<Order, "status" | "status_label"> }) {
  return <span className={cn("rounded-full px-3 py-1 text-xs font-medium", tones[order.status])}>{order.status_label}</span>;
}
