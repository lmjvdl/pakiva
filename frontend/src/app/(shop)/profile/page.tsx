import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ConsentToggle } from "@/features/marketing/components/consent-toggle";
import { getAccessToken } from "@/features/auth/lib/session";
import { userSchema } from "@/features/auth/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.profile, robots: { index: false } };

export default async function ProfilePage() {
  const token = await getAccessToken();
  if (!token) redirect("/login");
  const user = await apiGet("/accounts/me/", userSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  });
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-8">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }]} />
      <h1 className="text-xl font-black">{strings.profile}</h1>
      <div className="rounded-card border border-border bg-surface-raised p-4 text-sm">
        <p dir="ltr" className="text-start font-medium">{user.mobile}</p>
        <p className="mt-1 text-fg-muted">{[user.first_name, user.last_name].filter(Boolean).join(" ")}</p>
      </div>
      <Link href="/orders" className="transition-smooth rounded-card border border-border bg-surface-raised p-4 text-sm font-medium hover:shadow-card">
        {strings.myOrders}
      </Link>
      <Link href="/returns" className="transition-smooth rounded-card border border-border bg-surface-raised p-4 text-sm font-medium hover:shadow-card">
        مرجوعی‌های من
      </Link>
      <Link href="/tickets" className="transition-smooth rounded-card border border-border bg-surface-raised p-4 text-sm font-medium hover:shadow-card">
        {strings.myTickets}
      </Link>
      <Link href="/feedback" className="transition-smooth rounded-card border border-border bg-surface-raised p-4 text-sm font-medium hover:shadow-card">
        {strings.profileFeedback}
      </Link>
      <ConsentToggle />
      <form action="/session/logout" method="post">
        <Button type="submit" variant="soft" className="w-full">{strings.logout}</Button>
      </form>
    </div>
  );
}
