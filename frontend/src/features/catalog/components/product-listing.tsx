import { Suspense, type ReactNode } from "react";

import { Pagination } from "@/components/ui/pagination";
import { getFacets, getProducts } from "@/features/catalog/api";
import { FiltersPanel, ListingActiveFilters } from "@/features/catalog/components/filters-panel";
import { MobileFilters } from "@/features/catalog/components/mobile-filters";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { SortTabs } from "@/features/catalog/components/sort-tabs";
import type { HiddenFilter } from "@/features/catalog/components/facet-filters";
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
}

/** SSR listing: filters, sorting, grid and pagination driven entirely by the URL. */
export async function ProductListing({ basePath, fixedParams, params, header, hideDiscountToggle }: ProductListingProps) {
  const query = { ...params, ...fixedParams };
  // The facets are counted with the same filters as the list; its page and order do not matter to them.
  const facetQuery = Object.fromEntries(Object.entries(query).filter(([key]) => key !== "page" && key !== "ordering"));
  const hidden: HiddenFilter[] = [...(fixedParams.brand ? ["brand" as const] : []), ...(hideDiscountToggle ? ["has_discount" as const] : [])];
  const [products, facets] = await Promise.all([orNotFound(getProducts(query)), getFacets(facetQuery)]);
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const totalPages = Math.ceil(products.count / serverEnv.PRODUCTS_PAGE_SIZE);
  const panel = (
    <Suspense>
      <FiltersPanel facets={facets} hidden={hidden} />
    </Suspense>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-card border border-border bg-surface-raised p-4">
          {panel}
        </div>
      </aside>
      <div className="flex min-w-0 flex-col gap-4">
        {header}
        <div className="flex items-center gap-3">
          <Suspense><MobileFilters facets={facets} total={products.count}>{panel}</MobileFilters></Suspense>
          <p className="text-sm text-fg-muted">{formatNumber(products.count)} کالا</p>
        </div>
        <SortTabs basePath={basePath} params={params} />
        <Suspense><ListingActiveFilters facets={facets} /></Suspense>
        <ProductGrid products={products.results} />
        <Pagination page={page} totalPages={totalPages} basePath={basePath} params={params} />
      </div>
    </div>
  );
}
