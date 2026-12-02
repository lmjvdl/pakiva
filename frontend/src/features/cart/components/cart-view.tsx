"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";
import { CartLineRow } from "@/features/cart/components/cart-line-row";
import { CartSummary } from "@/features/cart/components/cart-summary";

/** Cart page body: lines + summary + "تأیید و پرداخت". */
export function CartView() {
  const { cart, loading, authenticated } = useCart();
  if (loading) return <Skeleton className="h-64 w-full" />;
  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-fg-muted">
        <ShoppingCart className="size-14" strokeWidth={1.25} />
        <p>{strings.emptyCart}</p>
        <Link href="/" className="text-sm text-primary-ink">{strings.continueShopping}</Link>
      </div>
    );
  }
  const payable = cart.items.some((line) => line.available);
  const href = authenticated ? "/checkout" : "/login?next=/checkout";
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <ul className="flex flex-col gap-3">
        {cart.items.map((line) => <CartLineRow key={`${line.product_id}-${line.variant_id ?? 0}`} line={line} />)}
      </ul>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <CartSummary
          itemsTotal={cart.items_total}
          insuranceTotal={cart.insurance_total}
          total={cart.total}
          action={
            <Link
              href={href}
              aria-disabled={!payable}
              className="transition-smooth flex h-12 items-center justify-center rounded-xl bg-primary font-medium text-primary-fg hover:bg-primary-strong active:scale-[0.98]"
            >
              {strings.confirmAndPay}
            </Link>
          }
        />
      </div>
    </div>
  );
}
