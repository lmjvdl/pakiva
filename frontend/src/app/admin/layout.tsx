import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminScope } from "@/features/admin/components/admin-scope";

export const metadata: Metadata = {
  title: { default: "پنل مدیریت", template: "%s | پنل مدیریت" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AdminScope>{children}</AdminScope>;
}
