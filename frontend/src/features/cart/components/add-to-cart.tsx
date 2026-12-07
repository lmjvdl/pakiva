"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ANALYTICS_CURRENCY, track, type AnalyticsItem } from "@/lib/analytics/events";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";

interface AddToCartProps {
  productId: number;
  /** Chosen color variant; null for products sold without colors. */
  variantId: number | null;
  inStock: boolean;
  maxQuantity: number;
  /** What GA4 should record when the shopper adds one unit. */
  analyticsItem: AnalyticsItem;
}

/** Add button that turns into a quantity stepper once the product is in the cart. */
export function AddToCart({ productId, variantId, inStock, maxQuantity, analyticsItem }: AddToCartProps) {
  const { add, setQuantity, quantityOf } = useCart();
  const [busy, setBusy] = useState(false);
  const quantity = quantityOf(productId, variantId);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  if (!inStock) return <Button disabled className="h-12 w-full">{strings.outOfStock}</Button>;
  if (quantity === 0) {
    return (
      <Button disabled={busy} onClick={() => run(async () => {
          await add(productId, variantId);
          track({ name: "add_to_cart", params: { currency: ANALYTICS_CURRENCY, value: analyticsItem.price, items: [analyticsItem] } });
        })} className="h-12 w-full">
        <ShoppingCart className="size-5" />
        {strings.addToCart}
      </Button>
    );
  }
  return (
    <div className="flex h-12 items-center justify-between rounded-xl border border-primary px-2">
      <button type="button" aria-label="+" disabled={busy || quantity >= maxQuantity} onClick={() => run(() => setQuantity(productId, variantId, quantity + 1))} className="rounded-lg p-2 text-primary-ink disabled:opacity-40">
        <Plus className="size-5" />
      </button>
      <span className="font-bold">{formatNumber(quantity)}</span>
      <button type="button" aria-label="-" disabled={busy} onClick={() => run(() => setQuantity(productId, variantId, quantity - 1))} className="rounded-lg p-2 text-primary-ink">
        <Minus className="size-5" />
      </button>
    </div>
  );
}
