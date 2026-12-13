"use client";

import { Home, LayoutGrid, Store, ShoppingCart, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { CartBadge } from "@/features/cart/components/cart-badge";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

import { useTextInputFocus } from "./use-text-input-focus";

const items = [
  { href: "/", label: strings.home, icon: Home, match: (p: string) => p === "/" },
  { href: "/categories", label: strings.categories, icon: LayoutGrid, match: (p: string) => p.startsWith("/categories") },
  { href: "/products", label: strings.products, icon: Store, match: (p: string) => p.startsWith("/products") || p.startsWith("/category"), featured: true },
  { href: "/cart", label: strings.cart, icon: ShoppingCart, match: (p: string) => p.startsWith("/cart") },
  { href: "/profile", label: strings.profile, icon: User, match: (p: string) => p.startsWith("/profile") || p.startsWith("/login") },
];

function FeaturedItem({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <li className="flex flex-1 justify-center">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        aria-label={label}
        className="transition-smooth -mt-7 flex flex-col items-center gap-0.5 text-[0.7rem] font-bold text-primary-ink active:scale-90"
      >
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-full bg-primary text-primary-fg shadow-card ring-4 ring-surface",
            active && "scale-105",
          )}
        >
          <Icon className="size-6" strokeWidth={2.2} />
        </span>
        {label}
      </Link>
    </li>
  );
}

/** Floating glass tab bar for mobile (Home is selected on the dashboard by default); slides away while typing. */
export function BottomNav() {
  const pathname = usePathname();
  const typing = useTextInputFocus();
  return (
    <nav
      aria-label="ناوبری اصلی"
      inert={typing}
      className={cn(
        "fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none lg:hidden",
        typing && "pointer-events-none translate-y-[150%] opacity-0",
      )}
    >
      <ul className="flex items-center justify-between rounded-full border border-border bg-glass p-1.5 shadow-card backdrop-blur-2xl backdrop-saturate-150">
        {items.map(({ href, label, icon: Icon, match, ...rest }) => {
          const active = match(pathname);
          if ("featured" in rest) return <FeaturedItem key={href} href={href} label={label} icon={Icon} active={active} />;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "transition-smooth flex flex-col items-center gap-0.5 rounded-full py-2 text-[0.7rem] active:scale-90",
                  active ? "bg-primary-soft font-bold text-primary-ink" : "text-fg-muted",
                )}
              >
                <span className="relative">
                  <Icon className={cn("transition-smooth size-5", active && "scale-110")} strokeWidth={active ? 2.4 : 1.8} />
                  {href === "/cart" && <CartBadge />}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
