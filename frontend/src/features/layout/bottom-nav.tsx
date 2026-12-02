"use client";

import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { CartBadge } from "@/features/cart/components/cart-badge";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const items = [
  { href: "/", label: strings.home, icon: Home, match: (p: string) => p === "/" },
  { href: "/categories", label: strings.categories, icon: LayoutGrid, match: (p: string) => p.startsWith("/categories") },
  { href: "/cart", label: strings.cart, icon: ShoppingCart, match: (p: string) => p.startsWith("/cart") },
  { href: "/profile", label: strings.profile, icon: User, match: (p: string) => p.startsWith("/profile") || p.startsWith("/login") },
];

/** Floating glass tab bar for mobile (Home is selected on the dashboard by default). */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="ناوبری اصلی"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:hidden"
    >
      <ul className="flex items-center justify-between rounded-full border border-border bg-glass p-1.5 shadow-card backdrop-blur-2xl backdrop-saturate-150">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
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
