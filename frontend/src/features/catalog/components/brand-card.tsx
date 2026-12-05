import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import type { BrandMini } from "@/features/catalog/schemas";

/** Brand card: a roomy logo tile above the name; shows the initial when the brand has no logo. */
export function BrandCard({ brand }: { brand: BrandMini }) {
  return (
    <Link
      href={`/brand/${brand.slug}`}
      className="transition-smooth group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-card hover:-translate-y-1 hover:border-primary active:scale-95 motion-reduce:hover:translate-y-0"
    >
      {/* Absolutely positioned content: percentage sizing inside an aspect-ratio flex box collapses on iOS WebKit. */}
      <span className="relative block aspect-[4/3]">
        {brand.icon ? (
          <span className="transition-smooth absolute inset-5 group-hover:scale-105">
            <MediaImage src={brand.icon} alt="" sizes="(min-width: 640px) 320px, 256px" fit="contain" quality={95} />
          </span>
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <span aria-hidden className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-2xl font-bold text-primary-ink">
              {brand.name.charAt(0)}
            </span>
          </span>
        )}
      </span>
      <span className="truncate border-t border-border bg-surface-sunken px-3 py-2.5 text-center text-sm font-semibold">{brand.name}</span>
    </Link>
  );
}
