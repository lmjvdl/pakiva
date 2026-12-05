import { SectionHeader } from "@/components/ui/section-header";
import { Slider } from "@/components/ui/slider";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductListItem } from "@/features/catalog/schemas";

interface CategoryRow {
  id: number;
  title: string;
  category_slug: string;
  products: ProductListItem[];
}

/** Admin-configured rows of one category's products, shown under the best sellers. */
export function CategoryRowsSection({ sections }: { sections: CategoryRow[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.id} className="defer-render">
          <SectionHeader title={section.title} href={`/products?category=${encodeURIComponent(section.category_slug)}`} />
          <Slider slideClassName="w-40 sm:w-48">
            {section.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </Slider>
        </section>
      ))}
    </>
  );
}
