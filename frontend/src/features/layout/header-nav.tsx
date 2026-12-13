"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const LINKS = [
  { href: "/products", label: strings.products },
  { href: "/articles", label: strings.articles },
] as const;

/** Desktop primary links with an active pill. */
export function HeaderNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 lg:flex">
      {LINKS.map(({ href, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "transition-smooth rounded-full px-4 py-2 text-sm font-medium hover:bg-surface-sunken",
              active ? "bg-primary-soft font-bold text-primary-ink" : "text-fg-muted hover:text-fg",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
