import { Check } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { Order } from "@/features/orders/schemas";

const STEPS = [
  { status: "paid", label: "پرداخت‌شده" },
  { status: "processing", label: "در حال پردازش" },
  { status: "packing", label: "در حال بسته‌بندی" },
  { status: "shipped", label: "ارسال‌شده" },
  { status: "delivered", label: "تحویل‌شده" },
] as const;

const PICKUP_STEPS = STEPS.filter((step) => step.status === "paid" || step.status === "delivered");

/** Vertical progress of an order; a cancelled order shows its recorded history instead. */
export function OrderTimeline({ order }: { order: Pick<Order, "status" | "timeline" | "shipping_is_pickup"> }) {
  const reached = new Map(order.timeline.map((event) => [event.status, event.created_at]));
  const steps = order.status === "cancelled"
    ? order.timeline.filter((e) => e.status !== "pending_payment").map((e) => ({ status: e.status, label: e.label }))
    : order.shipping_is_pickup ? PICKUP_STEPS : STEPS;
  const current = steps.findLastIndex((step) => reached.has(step.status));
  return (
    <ol className="flex flex-col rounded-card border border-border bg-surface-raised p-4">
      {steps.map((step, index) => {
        const at = reached.get(step.status);
        const done = index <= current;
        const danger = step.status === "cancelled";
        return (
          <li key={step.status} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2", danger ? "border-danger bg-danger text-surface" : done ? "border-primary bg-primary text-primary-fg" : "border-border text-transparent")}>
                <Check className="size-3.5" aria-hidden />
              </span>
              {index < steps.length - 1 && <span className={cn("w-0.5 flex-1", index < current ? "bg-primary" : "bg-border")} />}
            </div>
            <div className="pb-4 text-sm">
              <p className={cn(done ? "font-medium" : "text-fg-muted", danger && "text-danger")}>{step.label}</p>
              {at && <p className="text-xs text-fg-muted">{formatDateTime(at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
