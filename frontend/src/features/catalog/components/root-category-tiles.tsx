import { LayoutGrid } from "lucide-react";
import Link from "next/link";

import { CategoryTile } from "@/features/catalog/components/category-tile";
import { ScrollRow } from "@/features/catalog/components/scroll-row";
import type { CategoryNode } from "@/features/catalog/schemas";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";

const TILE_WIDTH = "w-20 shrink-0 snap-start sm:w-24 lg:w-28";

interface RootCategoryTilesProps {
  categories: CategoryNode[];
  activeSlug: string | undefined;
  basePath: string;
}

/** Top-level category filter as compact tiles in a scroll row; "All" is the default. */
export function RootCategoryTiles({ categories, activeSlug, basePath }: RootCategoryTilesProps) {
  const allActive = !activeSlug;
  return (
    <ScrollRow label={strings.categories}>
      <Link
        href={basePath}
        aria-current={allActive ? "true" : undefined}
        className={cn("transition-smooth group flex flex-col items-center gap-2 rounded-2xl p-1 active:scale-95", TILE_WIDTH)}
      >
        <span
          className={cn(
            "transition-smooth mt-2 flex size-10 items-center justify-center rounded-full group-hover:bg-primary-soft sm:size-12 lg:size-14",
            allActive ? "bg-primary-soft text-primary-ink ring-2 ring-primary" : "bg-surface-sunken text-fg-muted",
          )}
        >
          <LayoutGrid className="size-5 lg:size-6" aria-hidden />
        </span>
        <span className={cn("w-full text-center text-xs leading-5 sm:text-sm", allActive ? "font-black text-primary-ink" : "font-medium")}>
          {strings.all}
        </span>
      </Link>
      {categories.map((category) => (
        <CategoryTile
          key={category.id}
          category={category}
          compact
          className={TILE_WIDTH}
          href={`${basePath}?category=${category.slug}`}
          active={activeSlug === category.slug}
        />
      ))}
    </ScrollRow>
  );
}
