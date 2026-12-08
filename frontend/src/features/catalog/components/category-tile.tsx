import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/features/catalog/schemas";

/** Category entry: a soft circle whose picture is larger than the circle and breaks out of it, with the name below. */
interface CategoryTileProps {
  category: CategoryNode;
  className?: string;
  compact?: boolean;
  /** Overrides the default category page link (e.g. a listing filter). */
  href?: string;
  active?: boolean;
}

export function CategoryTile({ category, className, compact = false, href, active = false }: CategoryTileProps) {
  return (
    <Link
      href={href ?? `/category/${category.slug}`}
      aria-current={active ? "true" : undefined}
      className={cn("transition-smooth group flex flex-col items-center justify-start rounded-2xl p-1 active:scale-95", compact ? "gap-2" : "gap-3", className)}
    >
      <span className={cn(
          "transition-smooth relative block rounded-full group-hover:bg-primary-soft",
          active ? "bg-primary-soft ring-2 ring-primary" : "bg-surface-sunken",
          compact ? "mt-2 size-10 sm:size-12 lg:size-14" : "mt-3 size-16 sm:size-24 lg:size-28",
        )}>
        <span className="transition-smooth absolute -inset-x-1.5 -top-2 -bottom-0.5 block group-hover:-translate-y-1 group-hover:scale-105">
          <MediaImage src={category.icon} alt="" sizes="192px" quality={95} fit="contain" className="drop-shadow-md" />
        </span>
      </span>
      <span className={cn("line-clamp-2 w-full text-center text-xs leading-5 sm:text-sm", active ? "font-black text-primary-ink" : "font-medium")}>{category.name}</span>
    </Link>
  );
}
