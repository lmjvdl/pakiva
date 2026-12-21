import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getAccessToken } from "@/features/auth/lib/session";
import { ReturnDetail } from "@/features/returns/components/return-detail";
import { returnRequestSchema } from "@/features/returns/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: "جزئیات مرجوعی", robots: { index: false } };

export default async function ReturnPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=/returns/${number}`);
  const request = await apiGet(`/returns/requests/${encodeURIComponent(number)}/`, returnRequestSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: "مرجوعی‌های من", href: "/returns" }, { name: number, href: `/returns/${number}` }]} />
      <h1 className="text-xl font-black">جزئیات مرجوعی</h1>
      <ReturnDetail request={request} />
    </div>
  );
}
