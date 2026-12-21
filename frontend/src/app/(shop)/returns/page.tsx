import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { paginatedSchema } from "@/features/catalog/schemas";
import { getAccessToken } from "@/features/auth/lib/session";
import { ReturnStatusBadge } from "@/features/returns/components/return-status-badge";
import { returnRequestSchema } from "@/features/returns/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { formatDay, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: "مرجوعی‌های من", robots: { index: false } };

export default async function ReturnsPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/returns");
  const returns = await apiGet("/returns/requests/", paginatedSchema(returnRequestSchema), { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/returns");
    throw error;
  });
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: "مرجوعی‌های من", href: "/returns" }]} />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-black">مرجوعی‌های من</h1>
        <Link href="/return-policy" className="text-sm text-primary-ink">شرایط مرجوعی</Link>
      </div>
      {returns.results.length === 0 ? (
        <p className="text-fg-muted">هنوز درخواست مرجوعی ثبت نکرده‌اید. از صفحه‌ی هر سفارش تحویل‌شده می‌توانید آن را ثبت کنید.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {returns.results.map((request) => (
            <li key={request.number}>
              <Link href={`/returns/${request.number}`} className="transition-smooth flex items-center justify-between gap-3 rounded-card border border-border bg-surface-raised p-4 hover:shadow-card">
                <span className="flex min-w-0 flex-col gap-1 text-sm">
                  <b dir="ltr" className="text-start">{request.number}</b>
                  <span className="truncate text-xs text-fg-muted">{request.items.map((item) => item.title).join("، ")}</span>
                  <span className="text-xs text-fg-muted">{formatDay(request.created_at)}{request.refund_amount > 0 && ` · ${formatToman(request.refund_amount)}`}</span>
                </span>
                <ReturnStatusBadge status={request.status} label={request.status_label} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
