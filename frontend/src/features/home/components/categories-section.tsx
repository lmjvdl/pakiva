import { SectionHeader } from "@/components/ui/section-header";
import { CategoryTile } from "@/features/catalog/components/category-tile";
import type { CategoryNode } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

export function CategoriesSection({ categories }: { categories: CategoryNode[] }) {
  return (
    <section>
      <SectionHeader title={strings.categories} href="/categories" />
      <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10">
        {categories.map((category) => (
          <CategoryTile key={category.id} category={category} />
        ))}
      </div>
    </section>
  );
}
