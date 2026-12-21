import { ShoppingCart, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CartBadge } from "@/features/cart/components/cart-badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";
import { BackButton } from "@/features/layout/back-button";
import { HeaderNav } from "@/features/layout/header-nav";
import { ScrollGlassHeader } from "@/features/layout/scroll-glass-header";
import { SearchBox } from "@/features/layout/search-box";

const ACTION_LINK = "transition-smooth relative flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken active:scale-90";

/** Sticky glass header: logo, primary links, centered search, then theme / account / cart actions. */
export function Header() {
  return (
    <ScrollGlassHeader>
      <div className="page-container flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={publicEnv.NEXT_PUBLIC_SITE_NAME}>
          <Image src="/brand/logo.png" alt="" width={40} height={40} priority className="dark:hidden" />
          <Image src="/brand/logo-on-dark.png" alt="" width={40} height={40} priority className="hidden dark:block" />
          <span className="hidden text-lg font-black text-primary-ink sm:block">{publicEnv.NEXT_PUBLIC_SITE_NAME}</span>
        </Link>
        <HeaderNav />
        <div className="flex min-w-0 flex-1 lg:mx-auto lg:max-w-xl">
          <SearchBox />
        </div>
        <BackButton />
        <div className="hidden items-center gap-1 rounded-full border border-border bg-surface-raised/60 p-1 lg:flex">
          <ThemeToggle />
          <Link href="/profile" aria-label={strings.profile} className={ACTION_LINK}>
            <User aria-hidden className="size-5" />
          </Link>
          <Link href="/cart" aria-label={strings.cart} className={ACTION_LINK}>
            <ShoppingCart aria-hidden className="size-5" />
            <CartBadge />
          </Link>
        </div>
      </div>
    </ScrollGlassHeader>
  );
}
