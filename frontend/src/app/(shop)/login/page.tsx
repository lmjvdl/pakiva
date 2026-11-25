import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/components/login-form";
import { getAccessToken } from "@/features/auth/lib/session";
import { safeNextPath } from "@/features/auth/lib/next-path";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.login, robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await getAccessToken()) redirect(next);
  return (
    <div className="flex flex-col gap-6 py-10">
      <Breadcrumbs items={[{ name: strings.login, href: "/login" }]} />
      <h1 className="text-center text-xl font-black">{strings.login}</h1>
      <LoginForm next={next} />
    </div>
  );
}
