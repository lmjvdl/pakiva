import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/features/admin/components/admin-shell";
import { getAdminToken } from "@/features/admin/lib/session";
import { userSchema } from "@/features/auth/schemas";
import { ApiError, apiGet } from "@/lib/api/server";

/** Only an authenticated superuser may see the panel. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const token = await getAdminToken();
  if (!token) redirect("/admin/login");
  const user = await apiGet("/accounts/me/", userSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/admin/login");
    throw error;
  });
  if (!user.is_superuser) redirect("/admin/login");
  return <AdminShell username={user.first_name || user.mobile || "مدیر"}>{children}</AdminShell>;
}
