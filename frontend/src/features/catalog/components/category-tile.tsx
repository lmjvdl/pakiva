import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import type { CategoryNode } from "@/features/catalog/schemas";

/** Small square category card: icon + name. */
export function CategoryTile({ category }: { category: CategoryNode }) {
  return (
    <Link
      href={`/category/${category.slug}`}
      className="transition-smooth flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface-raised p-2 hover:-translate-y-0.5 hover:border-primary hover:shadow-card active:scale-95"
    >
      <span className="relative size-1/2 overflow-hidden rounded-xl">
        <MediaImage src={category.icon} alt="" sizes="64px" />
      </span>
      <span className="line-clamp-2 text-center text-xs font-medium">{category.name}</span>
    </Link>
  );
}
