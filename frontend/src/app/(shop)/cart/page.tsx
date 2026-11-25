import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";

import { CartView } from "@/features/cart/components/cart-view";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.cart, robots: { index: false } };

export default function CartPage() {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.cart, href: "/cart" }]} />
      <h1 className="text-xl font-black">{strings.cart}</h1>
      <CartView />
    </div>
  );
}
