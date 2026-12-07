import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/features/catalog/schemas";

/** Category entry: a soft circle whose picture is larger than the circle and breaks out of it, with the name below. */
export function CategoryTile({ category, className }: { category: CategoryNode; className?: string }) {
  return (
    <Link
      href={`/category/${category.slug}`}
      className={cn("transition-smooth group flex flex-col items-center justify-start gap-3 rounded-2xl p-1 active:scale-95", className)}
    >
      <span className="transition-smooth relative mt-3 block size-16 rounded-full bg-surface-sunken group-hover:bg-primary-soft sm:size-24 lg:size-28">
        <span className="transition-smooth absolute -inset-x-2 -top-3 -bottom-1 block group-hover:-translate-y-1 group-hover:scale-105">
          <MediaImage src={category.icon} alt="" sizes="192px" quality={95} fit="contain" className="drop-shadow-md" />
        </span>
      </span>
      <span className="line-clamp-2 w-full text-center text-xs font-medium leading-5 sm:text-sm">{category.name}</span>
    </Link>
  );
}
