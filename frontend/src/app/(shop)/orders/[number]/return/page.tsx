import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getAccessToken } from "@/features/auth/lib/session";
import { orderSchema } from "@/features/orders/schemas";
import { getReturnPolicy } from "@/features/returns/api";
import { ReturnForm } from "@/features/returns/components/return-form";
import { ReturnTerms } from "@/features/returns/components/return-terms";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: "درخواست مرجوعی", robots: { index: false } };

export default async function NewReturnPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=/orders/${number}/return`);
  const [order, policy] = await Promise.all([
    apiGet(`/shop/orders/${encodeURIComponent(number)}/`, orderSchema, { token, revalidate: false }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) redirect("/login");
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    }),
    getReturnPolicy(),
  ]);
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myOrders, href: "/orders" }, { name: number, href: `/orders/${number}` }, { name: "مرجوعی", href: `/orders/${number}/return` }]} />
      <h1 className="text-xl font-black">درخواست مرجوعی سفارش <span dir="ltr">{number}</span></h1>
      {order.return_info.eligible ? (
        <>
          <ReturnTerms policy={policy} />
          <ReturnForm order={order} policy={policy} />
        </>
      ) : (
        <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-4 text-sm">
          <p>{order.return_info.message}</p>
          <Link href={`/orders/${number}`} className="text-primary-ink">بازگشت به سفارش</Link>
        </div>
      )}
    </div>
  );
}
