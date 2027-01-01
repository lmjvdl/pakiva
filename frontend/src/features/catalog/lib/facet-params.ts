import type { Facets } from "@/features/catalog/schemas";
import { formatNumber, formatToman, toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";

/** Chosen filters as the products API takes them, e.g. `{ brand: "a,b", "attr.size.min": "5" }`. */
export type FilterValues = Record<string, string>;
/** Params to set; null or an empty string removes one. */
export type FilterChanges = Record<string, string | null>;

const FILTER_KEYS = new Set(["brand", "color", "min_price", "max_price", "in_stock", "has_discount"]);

/** True for the params the filter panel owns. */
export const isFilterKey = (key: string): boolean => FILTER_KEYS.has(key) || key.startsWith("attr.");

export const attributeKey = (slug: string): string => `attr.${slug}`;

export const csvOf = (values: FilterValues, key: string): string[] => values[key]?.split(",").filter(Boolean) ?? [];

/** The change that adds or removes one value of a comma-separated filter. */
export function toggleValue(values: FilterValues, key: string, value: string): FilterChanges {
  const current = csvOf(values, key);
  const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
  return { [key]: next.join(",") };
}

export function applyChanges(values: FilterValues, changes: FilterChanges): FilterValues {
  return Object.fromEntries(Object.entries({ ...values, ...changes }).filter((entry): entry is [string, string] => Boolean(entry[1])));
}

export interface ActiveFilter {
  id: string;
  label: string;
  /** What to change to drop just this filter. */
  clear: FilterChanges;
}

const rangeLabel = (min: string | undefined, max: string | undefined, format: (value: string) => string): string =>
  [min && `${strings.minPrice} ${format(min)}`, max && `${strings.maxPrice} ${format(max)}`].filter(Boolean).join(" ");

/** Every chosen filter as one removable chip, named the way the filter panel names it. */
export function activeFilters(values: FilterValues, facets: Facets): ActiveFilter[] {
  const each = (key: string, label: (value: string) => string | undefined): ActiveFilter[] =>
    csvOf(values, key).map((value) => ({ id: `${key}:${value}`, label: label(value) ?? value, clear: toggleValue(values, key, value) }));
  const range = (title: string, key: string, minKey: string, maxKey: string, format: (value: string) => string): ActiveFilter[] =>
    values[minKey] || values[maxKey] ? [{ id: key, label: `${title} ${rangeLabel(values[minKey], values[maxKey], format)}`, clear: { [minKey]: null, [maxKey]: null } }] : [];
  return [
    ...(values.in_stock === "true" ? [{ id: "in_stock", label: strings.inStockOnly, clear: { in_stock: null } }] : []),
    ...(values.has_discount === "true" ? [{ id: "has_discount", label: strings.hasDiscount, clear: { has_discount: null } }] : []),
    ...range(strings.price, "price", "min_price", "max_price", (value) => formatToman(Number(value))),
    ...each("brand", (slug) => facets.brands.find((brand) => brand.slug === slug)?.name),
    ...each("color", (id) => facets.colors.find((color) => String(color.id) === id)?.name),
    ...facets.attributes.flatMap((attribute) => {
      const key = attributeKey(attribute.slug);
      const named = (value: string) => `${attribute.name}: ${value}`;
      if (attribute.kind === "boolean") return values[key] === "true" ? [{ id: key, label: attribute.name, clear: { [key]: null } }] : [];
      if (attribute.kind === "number") return range(attribute.name, key, `${key}.min`, `${key}.max`, (value) => `${toPersianDigits(value)} ${attribute.unit}`.trim());
      return each(key, named);
    }),
  ];
}

/** The change that drops every filter of the panel at once. */
export const clearAll = (filters: ActiveFilter[]): FilterChanges => Object.assign({}, ...filters.flatMap(({ clear }) => Object.keys(clear).map((key) => ({ [key]: null }))));

export const filtersTitle = (count: number): string => (count > 0 ? `${strings.filters} (${formatNumber(count)})` : strings.filters);
