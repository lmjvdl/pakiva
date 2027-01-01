"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

import { ColorDot } from "@/components/ui/color-dot";
import { FilterOptions } from "@/features/catalog/components/filter-options";
import { PriceRangeForm } from "@/features/catalog/components/price-range-form";
import { attributeKey, csvOf, toggleValue, type FilterChanges, type FilterValues } from "@/features/catalog/lib/facet-params";
import type { Facets } from "@/features/catalog/schemas";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";

export type HiddenFilter = "brand" | "has_discount";

interface FacetFiltersProps {
  facets: Facets;
  values: FilterValues;
  onChange: (changes: FilterChanges) => void;
  /** Filters the page itself already fixes. */
  hidden?: HiddenFilter[];
}

/** Attribute groups open from the start; the others wait folded (an active one is always open). */
const OPEN_ATTRIBUTES = 3;

/** Every filter the product set has (price, brand, color, attributes). Knows nothing about where the choice is kept. */
export function FacetFilters({ facets, values, onChange, hidden = [] }: FacetFiltersProps) {
  const list = (key: string) => ({ selected: csvOf(values, key), onToggle: (value: string) => onChange(toggleValue(values, key, value)) });
  const range = (minKey: string, maxKey: string, limits: { min: number | null; max: number | null } | undefined, decimal = false) => (
    <PriceRangeForm
      key={`${values[minKey]}-${values[maxKey]}`} decimal={decimal} limits={limits}
      defaultMin={values[minKey] ?? ""} defaultMax={values[maxKey] ?? ""}
      onApply={(min, max) => onChange({ [minKey]: min, [maxKey]: max })}
    />
  );
  return (
    <div className="flex flex-col divide-y divide-border">
      <div className="flex flex-col gap-1 pb-2">
        <ToggleRow label={strings.inStockOnly} checked={values.in_stock === "true"} onChange={(on) => onChange({ in_stock: on ? "true" : null })} />
        {!hidden.includes("has_discount") && <ToggleRow label={strings.hasDiscount} checked={values.has_discount === "true"} onChange={(on) => onChange({ has_discount: on ? "true" : null })} />}
      </div>
      <FilterGroup title={`${strings.price} (تومان)`} open active={values.min_price || values.max_price ? 1 : 0}>
        {range("min_price", "max_price", facets.price)}
      </FilterGroup>
      {!hidden.includes("brand") && facets.brands.length > 0 && (
        <FilterGroup title={strings.brand} open active={csvOf(values, "brand").length}>
          <FilterOptions title={strings.brand} options={facets.brands.map(({ slug, name, count }) => ({ value: slug, label: name, count }))} {...list("brand")} />
        </FilterGroup>
      )}
      {facets.colors.length > 0 && (
        <FilterGroup title={strings.color} active={csvOf(values, "color").length}>
          <FilterOptions title={strings.color} options={facets.colors.map(({ id, name, hex_code, count }) => ({ value: String(id), label: name, count, mark: <ColorDot hex={hex_code} className="size-5" /> }))} {...list("color")} />
        </FilterGroup>
      )}
      {facets.attributes.map((attribute, index) => {
        const key = attributeKey(attribute.slug);
        const title = attribute.unit ? `${attribute.name} (${attribute.unit})` : attribute.name;
        if (attribute.kind === "boolean") {
          return <div key={key} className="py-1"><ToggleRow label={`${attribute.name} (${formatNumber(attribute.count ?? 0)})`} checked={values[key] === "true"} onChange={(on) => onChange({ [key]: on ? "true" : null })} /></div>;
        }
        const active = attribute.kind === "number" ? Number(Boolean(values[`${key}.min`] || values[`${key}.max`])) : csvOf(values, key).length;
        return (
          <FilterGroup key={key} title={title} open={index < OPEN_ATTRIBUTES} active={active}>
            {attribute.kind === "number"
              ? range(`${key}.min`, `${key}.max`, attribute.range, true)
              : <FilterOptions title={attribute.name} options={(attribute.options ?? []).map(({ value, count }) => ({ value, label: value, count }))} {...list(key)} />}
          </FilterGroup>
        );
      })}
    </div>
  );
}

function FilterGroup({ title, open = false, active, children }: { title: string; open?: boolean; active: number; children: ReactNode }) {
  const [expanded, setExpanded] = useState(open || active > 0);
  return (
    <details open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)} className="group/filter py-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{title}</span>
        {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[0.65rem] text-primary-fg">{formatNumber(active)}</span>}
        <ChevronDown aria-hidden className="transition-smooth size-4 text-fg-muted group-open/filter:rotate-180" />
      </summary>
      <div className="pb-3">{children}</div>
    </details>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
        <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span className="transition-smooth absolute inset-0 rounded-full bg-surface-sunken ring-1 ring-border peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary" />
        <span className="transition-smooth absolute start-0.5 size-5 rounded-full bg-surface-raised shadow-card peer-checked:translate-x-[-1.25rem]" />
      </span>
    </label>
  );
}
