import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";
import { heroPromos } from "@/features/home/hero-slides";

const tones = {
  primary: "bg-surface-raised text-fg [--tile:var(--primary)]",
  accent: "bg-surface-raised text-fg [--tile:var(--accent)]",
} as const;

/** Compact promo tiles shown beside the slider (stacked on desktop, side by side on mobile). */
export function HeroPromoTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
      {heroPromos.map(({ title, subtitle, href, icon: Icon, tone }) => (
        <Link
          key={href + title}
          href={href}
          className={cn(
            "transition-smooth group relative flex min-h-28 flex-col justify-between overflow-hidden rounded-card border border-border p-4 shadow-card hover:-translate-y-0.5 lg:p-5",
            tones[tone],
          )}
        >
          <span aria-hidden className="absolute -end-8 -top-8 size-28 rounded-full bg-[var(--tile)] opacity-15" />
          <span className="relative flex size-11 items-center justify-center rounded-2xl bg-[var(--tile)] text-surface shadow-card">
            <Icon className="size-6" aria-hidden />
          </span>
          <span className="relative flex items-end justify-between gap-2">
            <span>
              <span className="block text-base font-black">{title}</span>
              <span className="block text-xs text-fg-muted">{subtitle}</span>
            </span>
            <ChevronLeft className="transition-smooth size-5 shrink-0 text-fg-muted group-hover:-translate-x-1" aria-hidden />
          </span>
        </Link>
      ))}
    </div>
  );
}
