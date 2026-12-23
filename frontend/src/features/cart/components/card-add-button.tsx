"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";

interface CardAddButtonProps {
  productId: number;
  productHref: string;
  /** Products with varieties or colors need a choice, so the button leads to the product page instead. */
  needsChoice: boolean;
  className?: string;
}

const base =
  "transition-smooth flex size-10 items-center justify-center rounded-full bg-primary text-primary-fg shadow-card active:scale-90 disabled:opacity-60";

/** Compact round "add to cart" control that floats over a product card image without affecting its size. */
export function CardAddButton({ productId, productHref, needsChoice, className }: CardAddButtonProps) {
  const { add, quantityOf } = useCart();
  const [busy, setBusy] = useState(false);
  const inCart = !needsChoice && quantityOf(productId, null) > 0;

  if (needsChoice) {
    return (
      <Link href={productHref} aria-label={strings.addToCart} className={cn(base, className)}>
        <Plus className="size-5" aria-hidden />
      </Link>
    );
  }
  const onClick = async () => {
    setBusy(true);
    try {
      await add(productId, null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" aria-label={strings.addToCart} disabled={busy} onClick={onClick} className={cn(base, className)}>
      {inCart ? <Check className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />}
    </button>
  );
}
