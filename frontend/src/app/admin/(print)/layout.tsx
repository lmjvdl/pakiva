import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getAdminToken } from "@/features/admin/lib/session";

/** Printable documents, without the panel chrome; the API decides which of them this staff member may read. */
export default async function PrintLayout({ children }: { children: ReactNode }) {
  if (!(await getAdminToken())) redirect("/admin/login");
  return children;
}
