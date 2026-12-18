import type { ReactNode } from "react";

import { hasSession } from "@/features/auth/lib/session-state";
import { CartAddedPrompt } from "@/features/cart/components/cart-added-prompt";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { getBestSellers, getCategoryTree } from "@/features/catalog/api";
import { BottomNav } from "@/features/layout/bottom-nav";
import { Footer } from "@/features/layout/footer/footer";
import { Header } from "@/features/layout/header";

/** Page chrome: header, content, footer and the mobile glass bar. */
export async function ShopShell({ children }: { children: ReactNode }) {
  const [categories, bestSellers, authenticated] = await Promise.all([getCategoryTree(), getBestSellers(), hasSession()]);
  return (
    <CartProvider authenticated={authenticated}>
      <Header />
      <main className="animate-fade-up page-container min-w-0 pt-4 pb-4">{children}</main>
      <Footer categories={categories} bestSellers={bestSellers} />
      <BottomNav />
      <CartAddedPrompt />
    </CartProvider>
  );
}
