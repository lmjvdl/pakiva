"use client";

import { formatNumber } from "@/lib/format";
import { useCart } from "@/features/cart/components/cart-provider";

/** Small count bubble for cart icons. */
export function CartBadge() {
  const { cart } = useCart();
  if (cart.items_count === 0) return null;
  return (
    <span className="absolute -top-1 -end-1 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.65rem] font-bold text-accent-fg">
      {formatNumber(cart.items_count)}
    </span>
  );
}
