"use client";

import { SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { activeFilters, filtersTitle } from "@/features/catalog/lib/facet-params";
import type { Facets } from "@/features/catalog/schemas";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";

interface MobileFiltersProps {
  facets: Facets;
  /** Products found with the current filters. */
  total: number;
  children: ReactNode;
}

/** Filters trigger + sheet for small screens; the button at its foot says how many products are left. */
export function MobileFilters({ facets, total, children }: MobileFiltersProps) {
  const [open, setOpen] = useState(false);
  const active = activeFilters(Object.fromEntries(useSearchParams()), facets).length;
  return (
    <div className="lg:hidden">
      <Button variant="soft" onClick={() => setOpen(true)} className="h-11">
        <SlidersHorizontal className="size-4" />
        {filtersTitle(active)}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={filtersTitle(active)}>
        {children}
        <div className="sticky -bottom-4 -mx-4 mt-2 -mb-4 border-t border-border bg-surface-raised p-4">
          <Button onClick={() => setOpen(false)} className="h-12 w-full">{strings.showResults(formatNumber(total))}</Button>
        </div>
      </Sheet>
    </div>
  );
}
