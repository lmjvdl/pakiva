import { ShoppingCart, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CartBadge } from "@/features/cart/components/cart-badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";
import { SearchBox } from "@/features/layout/search-box";

/** Sticky glass header: logo, search, theme, account, cart. */
export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-glass backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={publicEnv.NEXT_PUBLIC_SITE_NAME}>
          <Image src="/brand/logo.png" alt="" width={40} height={40} priority className="dark:hidden" />
          <Image src="/brand/logo-on-dark.png" alt="" width={40} height={40} priority className="hidden dark:block" />
          <span className="hidden text-lg font-black text-primary sm:block">{publicEnv.NEXT_PUBLIC_SITE_NAME}</span>
        </Link>
        <SearchBox />
        <Link href="/products" className="transition-smooth hidden rounded-full px-3 py-2 text-sm hover:bg-surface-sunken lg:block">{strings.products}</Link>
        <Link href="/articles" className="transition-smooth hidden rounded-full px-3 py-2 text-sm hover:bg-surface-sunken lg:block">{strings.articles}</Link>
        <ThemeToggle />
        <Link href="/profile" aria-label={strings.profile} className="transition-smooth hidden size-10 items-center justify-center rounded-full hover:bg-surface-sunken lg:flex">
          <User className="size-5" />
        </Link>
        <Link href="/cart" aria-label={strings.cart} className="transition-smooth relative hidden size-10 items-center justify-center rounded-full hover:bg-surface-sunken lg:flex">
          <ShoppingCart className="size-5" />
          <CartBadge />
        </Link>
      </div>
    </header>
  );
}
