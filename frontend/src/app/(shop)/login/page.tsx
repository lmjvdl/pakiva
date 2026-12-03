import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/components/login-form";
import { LoginShell } from "@/features/auth/components/login-shell";
import { getAccessToken } from "@/features/auth/lib/session";
import { safeNextPath } from "@/features/auth/lib/next-path";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.login, robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await getAccessToken()) redirect(next);
  return (
    <div className="py-6 sm:py-10">
      <LoginShell>
        <LoginForm next={next} />
      </LoginShell>
    </div>
  );
}
