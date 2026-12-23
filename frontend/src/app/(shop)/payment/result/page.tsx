import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { variantLabel } from "@/lib/variant-label";
import { redirect } from "next/navigation";

import { TrackEvent } from "@/features/analytics/components/track-event";
import { getAccessToken } from "@/features/auth/lib/session";
import { getReturnPolicy } from "@/features/returns/api";
import { ReturnTerms } from "@/features/returns/components/return-terms";
import { OrderResultHero } from "@/features/orders/components/order-result-hero";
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
  const returnPolicy = failed ? null : await getReturnPolicy().catch(() => null);
  const purchasedItems: AnalyticsItem[] = order.items.map((line) => ({
    item_id: String(line.id),
    item_name: line.title,
    item_brand: line.brand_name,
    item_variant: variantLabel(line.option_name, line.color_name) || undefined,
    price: line.unit_price,
    quantity: line.quantity,
  }));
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
      <OrderResultHero order={order} failed={failed} />
      <OrderDetail order={order} />
      {!failed && returnPolicy?.is_enabled && <ReturnTerms policy={returnPolicy} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href="/orders" className="transition-smooth inline-flex h-12 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-strong active:scale-[0.97]">
          {strings.myOrders}
        </Link>
        <Link href="/" className="transition-smooth inline-flex h-12 items-center justify-center rounded-xl bg-primary-soft px-5 text-sm font-medium text-primary-ink hover:bg-surface-sunken active:scale-[0.97]">
          {strings.backToShop}
        </Link>
      </div>
    </div>
  );
}
