import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { addressSchema } from "@/features/checkout/schemas";
import { getReturnPolicy } from "@/features/returns/api";
import { ProductReturnNote } from "@/features/returns/components/product-return-note";
import { getAccessToken } from "@/features/auth/lib/session";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.checkout, robots: { index: false } };

export default async function CheckoutPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/checkout");
  const addresses = await apiGet("/accounts/addresses/", z.array(addressSchema), { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/checkout");
    throw error;
  });
  const returnPolicy = await getReturnPolicy().catch(() => null);
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.cart, href: "/cart" }, { name: strings.checkout, href: "/checkout" }]} />
      <h1 className="text-xl font-black">{strings.checkout}</h1>
      <CheckoutView initialAddresses={addresses} />
      {returnPolicy && <ProductReturnNote enabled={returnPolicy.is_enabled} returnable windowDays={returnPolicy.window_days} />}
    </div>
  );
}
