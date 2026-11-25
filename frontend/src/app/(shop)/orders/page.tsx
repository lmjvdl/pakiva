import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { paginatedSchema } from "@/features/catalog/schemas";
import { getAccessToken } from "@/features/auth/lib/session";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { orderSchema } from "@/features/orders/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { formatRial } from "@/lib/format";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.myOrders, robots: { index: false } };

export default async function OrdersPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/orders");
  const orders = await apiGet("/shop/orders/", paginatedSchema(orderSchema), { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/orders");
    throw error;
  });
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myOrders, href: "/orders" }]} />
      <h1 className="text-xl font-black">{strings.myOrders}</h1>
      {orders.results.length === 0 ? (
        <p className="text-fg-muted">{strings.noOrders}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {orders.results.map((order) => (
            <li key={order.number}>
              <Link href={`/orders/${order.number}`} className="transition-smooth flex items-center justify-between rounded-card border border-border bg-surface-raised p-4 hover:shadow-card">
                <span className="flex flex-col gap-1 text-sm">
                  <b dir="ltr" className="text-start">{order.number}</b>
                  <span className="text-fg-muted">{formatRial(order.total)}</span>
                </span>
                <OrderStatusBadge order={order} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
