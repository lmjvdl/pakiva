"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { strings } from "@/lib/strings";
import { useCart } from "@/features/cart/components/cart-provider";

/** The prompt leaves on its own so it never lingers over the page. */
const AUTO_DISMISS_MS = 12_000;
/** Pages where the cart or checkout is already on screen. */
const QUIET_PATHS = ["/cart", "/checkout", "/login"];

const buttonBase = "transition-smooth flex h-11 flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium active:scale-[0.98]";

/** After adding to the cart: continue to checkout (via login for guests) or keep shopping. */
export function CartAddedPrompt() {
  const { justAdded, dismissJustAdded, authenticated } = useCart();
  const pathname = usePathname();
  const quiet = QUIET_PATHS.some((path) => pathname.startsWith(path));

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(dismissJustAdded, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [justAdded, dismissJustAdded]);

  const product = justAdded?.product;
  if (!justAdded || !product || quiet) return null;
  return (
    <section
      role="status"
      aria-label={strings.addedToCart}
      className="animate-fade-up fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md flex-col gap-3 rounded-card border border-border bg-surface-raised p-3 shadow-card lg:inset-x-auto lg:bottom-6 lg:start-6 lg:mx-0 lg:w-96"
    >
      <div className="flex items-center gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl">
          <MediaImage src={product.cover} alt={product.title} sizes="56px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-success"><Check className="size-4" aria-hidden />{strings.addedToCart}</p>
          <p className="line-clamp-1 text-xs text-fg-muted">{product.title}</p>
        </div>
        <button type="button" aria-label={strings.close} onClick={dismissJustAdded} className="grid size-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken">
          <X className="size-5" />
        </button>
      </div>
      {!authenticated && <p className="text-xs leading-6 text-fg-muted">{strings.guestCheckoutHint}</p>}
      <div className="flex gap-2">
        <Link
          href={authenticated ? "/checkout" : "/login?next=/checkout"}
          onClick={dismissJustAdded}
          className={`${buttonBase} bg-primary text-primary-fg hover:bg-primary-strong`}
        >
          {authenticated ? strings.completePurchase : strings.loginAndCompletePurchase}
        </Link>
        <button type="button" onClick={dismissJustAdded} className={`${buttonBase} border border-border hover:border-primary`}>
          {strings.continueShopping}
        </button>
      </div>
      <Link href="/cart" onClick={dismissJustAdded} className="text-center text-xs text-primary-ink">{strings.viewCart}</Link>
    </section>
  );
}
