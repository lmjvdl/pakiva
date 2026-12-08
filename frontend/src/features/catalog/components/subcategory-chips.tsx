import { CategoryTile } from "@/features/catalog/components/category-tile";
import { ScrollRow } from "@/features/catalog/components/scroll-row";
import type { CategoryNode } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

const TILE_WIDTH = "w-20 shrink-0 snap-start sm:w-24 lg:w-28";

/** Compact category tiles for subcategories in one row; overflow scrolls horizontally (arrows on desktop). */
export function SubcategoryChips({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) return null;
  return (
    <ScrollRow label={strings.subcategories}>
      {categories.map((child) => (
        <CategoryTile key={child.id} category={child} compact className={TILE_WIDTH} />
      ))}
    </ScrollRow>
  );
}
