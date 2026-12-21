import { Suspense, type ReactNode } from "react";

import { Pagination } from "@/components/ui/pagination";
import { getFacets, getProducts } from "@/features/catalog/api";
import { FiltersPanel } from "@/features/catalog/components/filters-panel";
import { MobileFilters } from "@/features/catalog/components/mobile-filters";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { SortTabs } from "@/features/catalog/components/sort-tabs";
import { orNotFound } from "@/lib/api/not-found";
import { serverEnv } from "@/lib/env/server";
import { formatNumber } from "@/lib/format";

interface ProductListingProps {
  basePath: string;
  /** Params always applied by the page (e.g. category, brand). */
  fixedParams: Record<string, string>;
  /** User-controlled params from the URL. */
  params: Record<string, string>;
  header?: ReactNode;
  hideDiscountToggle?: boolean;
  /** Tailwind classes for the grid columns at large widths (use fewer columns when a side drawer is present). */
  gridClassName?: string;
}

/** SSR listing: filters, sorting, grid and pagination driven entirely by the URL. */
export async function ProductListing({ basePath, fixedParams, params, header, hideDiscountToggle, gridClassName }: ProductListingProps) {
  const query = { ...params, ...fixedParams };
  const facetQuery = { category: query.category };
  const [products, facets] = await Promise.all([orNotFound(getProducts(query)), getFacets(facetQuery)]);
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const totalPages = Math.ceil(products.count / serverEnv.PRODUCTS_PAGE_SIZE);
  const panel = (
    <Suspense>
      <FiltersPanel facets={facets} hideDiscountToggle={hideDiscountToggle} />
    </Suspense>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-card border border-border bg-surface-raised p-4">
          {panel}
        </div>
      </aside>
      <div className="flex min-w-0 flex-col gap-4">
        {header}
        <div className="flex items-center gap-3">
          <MobileFilters>{panel}</MobileFilters>
          <p className="text-sm text-fg-muted">{formatNumber(products.count)} کالا</p>
        </div>
        <SortTabs basePath={basePath} params={params} />
        <ProductGrid products={products.results} className={gridClassName} />
        <Pagination page={page} totalPages={totalPages} basePath={basePath} params={params} />
      </div>
    </div>
  );
}
