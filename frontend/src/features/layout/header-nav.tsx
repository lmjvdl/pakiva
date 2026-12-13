"use client";

import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const PRODUCTS_HREF = "/products";

/** Desktop primary links with an active pill. */
export function HeaderNav() {
  const pathname = usePathname();
  const productsActive = pathname.startsWith("/products");
  return (
    <nav aria-label="ناوبری اصلی" className="hidden items-center gap-2 lg:flex">
      <Link
        href={PRODUCTS_HREF}
        aria-current={productsActive ? "page" : undefined}
        className={cn(
          "transition-smooth inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-black text-primary-fg shadow-card ring-4 hover:-translate-y-0.5 hover:bg-primary-strong active:scale-[0.97]",
          productsActive ? "ring-primary/30" : "ring-primary-soft",
        )}
      >
        <LayoutGrid className="size-4" aria-hidden />
        {strings.products}
      </Link>
      <Link
        href="/articles"
        aria-current={pathname.startsWith("/articles") ? "page" : undefined}
        className={cn(
          "transition-smooth rounded-full px-4 py-2 text-sm font-medium hover:bg-surface-sunken",
          pathname.startsWith("/articles") ? "bg-primary-soft font-bold text-primary-ink" : "text-fg-muted hover:text-fg",
        )}
      >
        {strings.articles}
      </Link>
    </nav>
  );
}
