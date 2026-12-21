"use client";

import { formatNumber } from "@/lib/format";
import { useCart } from "@/features/cart/components/cart-provider";

/** Inline count of the items in the cart, for list rows (hidden while the cart is empty). */
export function CartCountPill() {
  const { cart } = useCart();
  if (cart.items_count === 0) return null;
  return (
    <span className="flex min-w-6 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-xs font-bold text-accent-fg">
      {formatNumber(cart.items_count)}
    </span>
  );
}
