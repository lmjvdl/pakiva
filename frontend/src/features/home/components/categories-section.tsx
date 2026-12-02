import { SectionHeader } from "@/components/ui/section-header";
import { CategoryTile } from "@/features/catalog/components/category-tile";
import type { CategoryNode } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

const MAX_VISIBLE = 18;
/** Fixed tile widths: a swipeable two-row strip on mobile, a centered wrapping grid from `sm` up. */
const TILE_WIDTH = "w-[4.75rem] shrink-0 snap-start sm:w-28 lg:w-32 xl:w-36";

export function CategoriesSection({ categories }: { categories: CategoryNode[] }) {
  return (
    <section>
      <SectionHeader title={strings.categories} href="/categories" />
      <div className="-mx-4 grid snap-x auto-cols-max grid-flow-col grid-rows-1 gap-x-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex sm:flex-wrap sm:justify-center sm:gap-2.5 sm:overflow-visible sm:px-0 lg:gap-3">
        {categories.slice(0, MAX_VISIBLE).map((category) => (
          <CategoryTile key={category.id} category={category} className={TILE_WIDTH} />
        ))}
      </div>
    </section>
  );
}
