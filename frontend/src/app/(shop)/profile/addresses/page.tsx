import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import { AddressManager } from "@/features/addresses/components/address-manager";
import { getAccessToken } from "@/features/auth/lib/session";
import { addressSchema } from "@/features/checkout/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.myAddresses, robots: { index: false } };

export default async function AddressesPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile/addresses");
  const addresses = await apiGet("/accounts/addresses/", z.array(addressSchema), { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/profile/addresses");
    throw error;
  });
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myAddresses, href: "/profile/addresses" }]} />
      <h1 className="text-xl font-black">{strings.myAddresses}</h1>
      <AddressManager initialAddresses={addresses} />
    </div>
  );
}
