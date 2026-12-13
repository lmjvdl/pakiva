import { ShoppingCart, User } from "lucide-react";
import Image from "next/image";
import { LayoutGrid } from "lucide-react";
import Link from "next/link";

import { CartBadge } from "@/features/cart/components/cart-badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";
import { BackButton } from "@/features/layout/back-button";
import { ScrollGlassHeader } from "@/features/layout/scroll-glass-header";
import { SearchBox } from "@/features/layout/search-box";

/** Sticky glass header: logo, search, theme, account, cart. */
export function Header() {
  return (
    <ScrollGlassHeader>
      <div className="page-container flex h-16 items-center gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={publicEnv.NEXT_PUBLIC_SITE_NAME}>
          <Image src="/brand/logo.png" alt="" width={40} height={40} priority className="dark:hidden" />
          <Image src="/brand/logo-on-dark.png" alt="" width={40} height={40} priority className="hidden dark:block" />
          <span className="hidden text-lg font-black text-primary-ink sm:block">{publicEnv.NEXT_PUBLIC_SITE_NAME}</span>
        </Link>
        <SearchBox />
        <BackButton />
        <Link
          href="/products"
          className="transition-smooth hidden items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-black text-primary-fg shadow-card ring-4 ring-primary-soft hover:-translate-y-0.5 hover:bg-primary-strong active:scale-[0.97] lg:inline-flex"
        >
          <LayoutGrid className="size-4" aria-hidden />
          {strings.products}
        </Link>
        <Link href="/articles" className="transition-smooth hidden rounded-full px-3 py-2 text-sm hover:bg-surface-sunken lg:block">{strings.articles}</Link>
        <div className="hidden lg:block">
          <ThemeToggle />
        </div>
        <Link href="/profile" aria-label={strings.profile} className="transition-smooth hidden size-11 items-center justify-center rounded-full hover:bg-surface-sunken lg:flex">
          <User className="size-5" />
        </Link>
        <Link href="/cart" aria-label={strings.cart} className="transition-smooth relative hidden size-11 items-center justify-center rounded-full hover:bg-surface-sunken lg:flex">
          <ShoppingCart className="size-5" />
          <CartBadge />
        </Link>
      </div>
    </ScrollGlassHeader>
  );
}
