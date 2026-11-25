import { Zap } from "lucide-react";
import Link from "next/link";

import { Slider } from "@/components/ui/slider";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductListItem } from "@/features/catalog/schemas";
import { strings } from "@/lib/strings";

/** "شگفت‌انگیز" discounted-products slider with a trailing show-all card. */
export function AmazingSection({ products }: { products: ProductListItem[] }) {
  if (products.length === 0) return null;
  return (
    <section className="rounded-card bg-primary p-3 text-primary-fg sm:p-4">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-black">
        <Zap className="size-5 fill-current" />
        {strings.amazing}
      </h2>
      <Slider slideClassName="w-40 sm:w-48" autoplayMs={4000}>
        {[
          ...products.map((product) => <ProductCard key={product.id} product={product} className="text-fg" />),
          <Link
            key="show-all"
            href="/amazing"
            className="transition-smooth flex h-full min-h-60 flex-col items-center justify-center gap-2 rounded-card border border-current/30 font-bold hover:bg-primary-strong"
          >
            {strings.showAll}
          </Link>,
        ]}
      </Slider>
    </section>
  );
}
