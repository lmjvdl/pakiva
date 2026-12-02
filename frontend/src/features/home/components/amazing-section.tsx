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
    <section className="defer-render relative overflow-hidden rounded-card bg-[linear-gradient(135deg,var(--primary),color-mix(in_oklab,var(--primary)_55%,var(--accent)))] p-3 text-primary-fg shadow-card sm:p-5">
      <span aria-hidden className="bg-dots pointer-events-none absolute inset-0 opacity-10" />
      <span aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full bg-surface-raised opacity-15" />
      <div className="relative mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-black sm:text-2xl">
          <span className="flex size-9 items-center justify-center rounded-xl bg-surface-raised text-primary-ink shadow-card">
            <Zap className="size-5 fill-current" aria-hidden />
          </span>
          {strings.amazing}
        </h2>
        <Link href="/amazing" className="transition-smooth flex min-h-9 items-center rounded-full bg-surface-raised px-4 text-sm font-bold text-fg hover:-translate-y-0.5">
          {strings.showAll}
        </Link>
      </div>
      <Slider className="relative" slideClassName="w-40 sm:w-48" autoplayMs={4000}>
        {[
          ...products.map((product) => <ProductCard key={product.id} product={product} className="text-fg" />),
          <Link
            key="show-all"
            href="/amazing"
            className="transition-smooth flex h-full min-h-60 flex-col items-center justify-center gap-2 rounded-card border border-current/30 font-bold hover:bg-surface-raised/20"
          >
            {strings.showAll}
          </Link>,
        ]}
      </Slider>
    </section>
  );
}
