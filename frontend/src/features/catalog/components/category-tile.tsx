import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/features/catalog/schemas";

/** Category entry: round icon with a name; a bordered square card from `sm` up. */
export function CategoryTile({ category, className }: { category: CategoryNode; className?: string }) {
  return (
    <Link
      href={`/category/${category.slug}`}
      className={cn(
        "transition-smooth group flex flex-col items-center justify-start gap-2 rounded-2xl p-1 active:scale-95",
        "sm:aspect-square sm:justify-center sm:border sm:border-border sm:bg-surface-raised sm:p-2 sm:hover:-translate-y-0.5 sm:hover:border-primary sm:hover:shadow-card",
        className,
      )}
    >
      <span className="transition-smooth relative size-16 overflow-hidden rounded-full border border-border bg-primary-soft p-0.5 shadow-card group-hover:scale-105 sm:size-[55%] sm:border-0 sm:shadow-none">
        <MediaImage src={category.icon} alt="" sizes="192px" quality={95} className="rounded-full" />
      </span>
      <span className="line-clamp-2 w-full text-center text-xs font-medium leading-5">{category.name}</span>
    </Link>
  );
}
