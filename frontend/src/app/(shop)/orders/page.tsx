import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { paginatedSchema } from "@/features/catalog/schemas";
import { getAccessToken } from "@/features/auth/lib/session";
import { OrderCard } from "@/features/orders/components/order-card";
import { orderSchema } from "@/features/orders/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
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
        <div className="grid place-items-center gap-3 rounded-card border border-dashed border-border py-16 text-center">
          <ShoppingBag className="size-12 text-fg-muted" strokeWidth={1.25} aria-hidden />
          <p className="text-fg-muted">{strings.noOrders}</p>
          <Link href="/" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-fg">{strings.backToShop}</Link>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {orders.results.map((order) => (
            <li key={order.number}>
              <OrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
