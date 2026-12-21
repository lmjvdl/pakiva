import type { ReactNode } from "react";

import { PresenceBeacon } from "@/features/presence/presence-beacon";
import { AccountScope } from "@/features/profile/components/account-scope";
import { ShopShell } from "@/features/layout/shop-shell";

/** Render per request so builds never need the backend; fetches are cached by the data cache. */
export const dynamic = "force-dynamic";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <ShopShell>
      {children}
      <PresenceBeacon />
      <AccountScope />
    </ShopShell>
  );
}
