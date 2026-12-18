import { ChevronLeft, MapPin, LifeBuoy, MessageSquareHeart, PackageOpen, ShoppingCart, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { CartCountPill } from "@/features/cart/components/cart-count-pill";
import { strings } from "@/lib/strings";

interface MenuItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra content before the chevron, e.g. a count. */
  trailing?: ReactNode;
}

const ITEMS: readonly MenuItem[] = [
  { href: "/cart", label: strings.cart, icon: ShoppingCart, trailing: <CartCountPill /> },
  { href: "/orders", label: strings.myOrders, icon: PackageOpen },
  { href: "/profile/addresses", label: strings.myAddresses, icon: MapPin },
  { href: "/returns", label: "مرجوعی‌های من", icon: Undo2 },
  { href: "/tickets", label: strings.myTickets, icon: LifeBuoy },
  { href: "/feedback", label: strings.profileFeedback, icon: MessageSquareHeart },
];

/** Icon list of the account sections, one tappable row each. */
export function ProfileMenu() {
  return (
    <nav aria-label={strings.profile} className="overflow-hidden rounded-3xl border border-border bg-surface-raised shadow-card">
      <ul className="divide-y divide-border">
        {ITEMS.map(({ href, label, icon: Icon, trailing }) => (
          <li key={href}>
            <Link href={href} className="transition-smooth group flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-sunken">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex-1 text-sm font-medium">{label}</span>
              {trailing}
              <ChevronLeft aria-hidden className="size-4 text-fg-muted transition-transform group-hover:-translate-x-1 motion-reduce:transition-none" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
