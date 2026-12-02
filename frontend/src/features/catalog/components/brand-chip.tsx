import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import type { BrandMini } from "@/features/catalog/schemas";

/** Compact brand box: icon + name only. */
export function BrandChip({ brand }: { brand: BrandMini }) {
  return (
    <Link
      href={`/brand/${brand.slug}`}
      className="transition-smooth flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-2.5 py-1.5 hover:border-primary hover:shadow-card"
    >
      <span className="relative size-7 shrink-0 overflow-hidden rounded-lg">
        <MediaImage src={brand.icon} alt="" sizes="28px" fit="contain" />
      </span>
      <span className="truncate text-xs font-medium">{brand.name}</span>
    </Link>
  );
}
