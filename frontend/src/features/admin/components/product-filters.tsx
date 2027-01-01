"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useFacets } from "@/features/admin/lib/use-facets";
import { ActiveFilters } from "@/features/catalog/components/active-filters";
import { FacetFilters } from "@/features/catalog/components/facet-filters";
import { activeFilters, filtersTitle, type FilterChanges, type FilterValues } from "@/features/catalog/lib/facet-params";

interface ProductFiltersProps {
  /** Staff product list the filters belong to, e.g. `inventory/stock/`. */
  endpoint: string;
  /** What else narrows the list (search, category, status), so the counts match it. */
  context?: Record<string, string | undefined>;
  values: FilterValues;
  onChange: (changes: FilterChanges) => void;
}

/** The storefront's full filter set for a staff product list: one button, a sheet, and the chosen filters as chips. */
export function ProductFilters({ endpoint, context = {}, values, onChange }: ProductFiltersProps) {
  const [open, setOpen] = useState(false);
  const facets = useFacets(endpoint, { ...context, ...values });
  const active = activeFilters(values, facets);
  return (
    <>
      <Button variant="soft" className="h-10" onClick={() => setOpen(true)}>
        <SlidersHorizontal aria-hidden className="size-4" />
        {filtersTitle(active.length)}
      </Button>
      <ActiveFilters filters={active} onChange={onChange} />
      <Sheet open={open} onClose={() => setOpen(false)} title={filtersTitle(active.length)}>
        <div className="mx-auto max-w-2xl"><FacetFilters facets={facets} values={values} onChange={onChange} /></div>
      </Sheet>
    </>
  );
}
