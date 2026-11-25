import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getAccessToken } from "@/features/auth/lib/session";
import { OrderDetail } from "@/features/orders/components/order-detail";
import { orderSchema } from "@/features/orders/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.orderDetails, robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=/orders/${number}`);
  const order = await apiGet(`/shop/orders/${encodeURIComponent(number)}/`, orderSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myOrders, href: "/orders" }, { name: number, href: `/orders/${number}` }]} />
      <h1 className="text-xl font-black">{strings.orderDetails}</h1>
      <OrderDetail order={order} />
    </div>
  );
}
