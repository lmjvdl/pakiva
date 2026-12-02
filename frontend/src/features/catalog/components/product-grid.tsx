import { strings } from "@/lib/strings";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductListItem } from "@/features/catalog/schemas";

/** Responsive product grid with an empty state. */
export function ProductGrid({ products, className = "xl:grid-cols-4 2xl:grid-cols-5" }: { products: ProductListItem[]; className?: string }) {
  if (products.length === 0) {
    return <p className="rounded-card border border-dashed border-border p-10 text-center text-fg-muted">{strings.noResults}</p>;
  }
  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${className}`}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 4} />
      ))}
    </div>
  );
}
