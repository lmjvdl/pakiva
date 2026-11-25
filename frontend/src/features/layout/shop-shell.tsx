import type { ReactNode } from "react";

import { hasSession } from "@/features/auth/lib/session-state";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { getBrands, getCategoryTree } from "@/features/catalog/api";
import { BottomNav } from "@/features/layout/bottom-nav";
import { Footer } from "@/features/layout/footer/footer";
import { Header } from "@/features/layout/header";

/** Page chrome: header, content, footer and the mobile glass bar. */
export async function ShopShell({ children }: { children: ReactNode }) {
  const [categories, brands, authenticated] = await Promise.all([getCategoryTree(), getBrands(), hasSession()]);
  return (
    <CartProvider authenticated={authenticated}>
      <Header />
      <main className="animate-fade-up mx-auto min-w-0 max-w-7xl px-4 pt-4 pb-4">{children}</main>
      <Footer categories={categories} brands={brands} />
      <BottomNav />
    </CartProvider>
  );
}
