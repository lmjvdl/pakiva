import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getAdminToken } from "@/features/admin/lib/session";

/** Printable documents: superuser only, without the panel chrome. */
export default async function PrintLayout({ children }: { children: ReactNode }) {
  if (!(await getAdminToken())) redirect("/admin/login");
  return children;
}
