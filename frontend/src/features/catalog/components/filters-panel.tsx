"use client";

import { ActiveFilters } from "@/features/catalog/components/active-filters";
import { FacetFilters, type HiddenFilter } from "@/features/catalog/components/facet-filters";
import { useUrlFilters } from "@/features/catalog/hooks/use-url-filters";
import { activeFilters } from "@/features/catalog/lib/facet-params";
import type { Facets } from "@/features/catalog/schemas";
import { cn } from "@/lib/cn";

/** Filter panel of a storefront listing; the choice lives in the page address. */
export function FiltersPanel({ facets, hidden }: { facets: Facets; hidden?: HiddenFilter[] }) {
  const { values, update, pending } = useUrlFilters();
  return (
    <div className={cn("transition-opacity", pending && "opacity-60")}>
      <FacetFilters facets={facets} values={values} onChange={update} hidden={hidden} />
    </div>
  );
}

/** Chips of the filters in the page address. */
export function ListingActiveFilters({ facets }: { facets: Facets }) {
  const { values, update } = useUrlFilters();
  return <ActiveFilters filters={activeFilters(values, facets)} onChange={update} />;
}
