import { SectionHeader } from "@/components/ui/section-header";
import { Slider } from "@/components/ui/slider";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductSpotlights, isShortRow } from "@/features/catalog/components/product-spotlights";
import type { ProductListItem } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

export function BestSellersSection({ products }: { products: ProductListItem[] }) {
  if (products.length === 0) return null;
  return (
    <section className="defer-render">
      <SectionHeader title={strings.bestSellers} href="/products?ordering=-sold_count" />
      {isShortRow(products) ? (
        <ProductSpotlights products={products} />
      ) : (
        <Slider slideClassName="w-40 sm:w-48" autoplayMs={5000}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </Slider>
      )}
    </section>
  );
}
