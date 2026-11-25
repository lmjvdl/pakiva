import type { ReactNode } from "react";

import { hasSession } from "@/features/auth/lib/session-state";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { getBrands, getCategoryTree } from "@/features/catalog/api";
import { BottomNav } from "@/features/layout/bottom-nav";
import { DrawerNav } from "@/features/layout/drawer-nav";
import { Footer } from "@/features/layout/footer/footer";
import { Header } from "@/features/layout/header";

/** Page chrome: header, desktop right drawer, mobile glass bar, footer. */
export async function ShopShell({ children }: { children: ReactNode }) {
  const [categories, brands, authenticated] = await Promise.all([getCategoryTree(), getBrands(), hasSession()]);
  return (
    <CartProvider authenticated={authenticated}>
      <Header />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-4 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-card border border-border bg-surface-raised p-3">
            <DrawerNav categories={categories} brands={brands} />
          </div>
        </aside>
        <main className="animate-fade-up min-w-0 pb-4">{children}</main>
      </div>
      <Footer categories={categories} brands={brands} />
      <BottomNav />
    </CartProvider>
  );
}
