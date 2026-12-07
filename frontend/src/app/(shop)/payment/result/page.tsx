import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { TrackEvent } from "@/features/analytics/components/track-event";
import { getAccessToken } from "@/features/auth/lib/session";
import { OrderDetail } from "@/features/orders/components/order-detail";
import { orderSchema } from "@/features/orders/schemas";
import { ANALYTICS_CURRENCY, type AnalyticsItem } from "@/lib/analytics/events";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.paymentResult, robots: { index: false } };

interface PageProps {
  searchParams: Promise<{ order?: string }>;
}

export default async function PaymentResultPage({ searchParams }: PageProps) {
  const { order: number } = await searchParams;
  const token = await getAccessToken();
  if (!token || !number) redirect("/login");
  const order = await apiGet(`/shop/orders/${encodeURIComponent(number)}/`, orderSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  });
  const failed = order.status === "cancelled";
  const purchasedItems: AnalyticsItem[] = order.items.map((line) => ({
    item_id: String(line.id),
    item_name: line.title,
    item_brand: line.brand_name,
    item_variant: line.color_name || undefined,
    price: line.unit_price,
    quantity: line.quantity,
  }));
  const Icon = failed ? XCircle : CheckCircle2;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 py-6">
      {!failed && order.paid_at !== null && (
        <TrackEvent
          onceKey={order.number}
          event={{
            name: "purchase",
            params: { transaction_id: order.number, currency: ANALYTICS_CURRENCY, value: order.total, shipping: order.shipping_cost, items: purchasedItems },
          }}
        />
      )}
      <Breadcrumbs items={[{ name: strings.myOrders, href: "/orders" }, { name: strings.paymentResult, href: "/payment/result" }]} />
      <div className="flex flex-col items-center gap-2 text-center">
        <Icon className={failed ? "size-16 text-danger" : "size-16 text-success"} strokeWidth={1.5} />
        <h1 className="text-lg font-black">{order.status_message}</h1>
      </div>
      <OrderDetail order={order} />
      <div className="flex justify-center gap-4 text-sm text-primary-ink">
        <Link href="/orders">{strings.myOrders}</Link>
        <Link href="/">{strings.backToShop}</Link>
      </div>
    </div>
  );
}
