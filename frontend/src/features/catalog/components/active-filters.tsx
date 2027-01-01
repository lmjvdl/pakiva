import { X } from "lucide-react";

import { clearAll, type ActiveFilter, type FilterChanges } from "@/features/catalog/lib/facet-params";
import { strings } from "@/lib/strings";

interface ActiveFiltersProps {
  filters: ActiveFilter[];
  onChange: (changes: FilterChanges) => void;
}

/** The chosen filters as removable chips, so what narrows the list is always visible. */
export function ActiveFilters({ filters, onChange }: ActiveFiltersProps) {
  if (filters.length === 0) return null;
  return (
    <ul aria-label={strings.activeFilters} className="flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <li key={filter.id}>
          <button type="button" aria-label={strings.removeFilter(filter.label)} onClick={() => onChange(filter.clear)} className="transition-smooth flex min-h-9 items-center gap-1.5 rounded-full bg-primary-soft px-3 text-xs font-medium text-primary-ink hover:bg-surface-sunken">
            {filter.label}
            <X aria-hidden className="size-3.5" />
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={() => onChange(clearAll(filters))} className="min-h-9 px-1 text-xs font-medium text-danger hover:underline">{strings.clearFilters}</button>
      </li>
    </ul>
  );
}
