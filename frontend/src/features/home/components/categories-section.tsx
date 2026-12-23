import { SectionHeader } from "@/components/ui/section-header";
import { CategoryTile } from "@/features/catalog/components/category-tile";
import type { CategoryNode } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

const MAX_VISIBLE = 18;
/** Fixed tile widths: a swipeable single-row strip on mobile, a centered wrapping grid from `sm` up (twelve per row on desktop). */
const TILE_WIDTH = "w-[4.75rem] shrink-0 snap-start sm:w-28 lg:w-[calc(100%/12-0.5rem)]";

export function CategoriesSection({ categories }: { categories: CategoryNode[] }) {
  return (
    <section>
      <SectionHeader title={strings.categories} href="/categories" />
      <div className="-mx-4 flex snap-x gap-x-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:overflow-visible sm:px-0 lg:gap-2">
        {categories.slice(0, MAX_VISIBLE).map((category) => (
          <CategoryTile key={category.id} category={category} className={TILE_WIDTH} />
        ))}
      </div>
    </section>
  );
}
