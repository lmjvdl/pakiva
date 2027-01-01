import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/features/admin/components/admin-shell";
import { SeenToursProvider } from "@/features/onboarding/lib/seen-tours-context";
import { AccessProvider } from "@/features/admin/lib/access-context";
import { getSeenTours } from "@/features/admin/lib/seen-tours";
import { getCurrentStaff } from "@/features/admin/lib/current-staff";

/** Only superusers and staff holding a role may see the panel; each sees the sections their role opens. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentStaff();
  if (!user) redirect("/admin/login");
  const seenTours = await getSeenTours();
  return (
    <AccessProvider access={{ is_superuser: user.is_superuser, permissions: user.permissions }}>
      <SeenToursProvider initial={seenTours}>
      <AdminShell username={[user.first_name, user.last_name].filter(Boolean).join(" ") || user.mobile || "مدیر"}>{children}</AdminShell>
      </SeenToursProvider>
    </AccessProvider>
  );
}
