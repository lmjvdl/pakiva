export type RawSearchParams = Record<string, string | string[] | undefined>;

const ALLOWED_KEYS = new Set([
  "page", "ordering", "search", "brand", "color", "category", "min_price", "max_price", "in_stock", "has_discount",
]);

/** Keep only the query params the products API understands (incl. attr.* filters). */
export function pickListingParams(raw: RawSearchParams): Record<string, string> {
  const picked: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first && (ALLOWED_KEYS.has(key) || key.startsWith("attr."))) picked[key] = first;
  }
  return picked;
}

/** True when any filter other than pagination/sorting is active. */
export function hasActiveFilters(params: Record<string, string>): boolean {
  return Object.keys(params).some((key) => !["page", "ordering"].includes(key));
}

/** Build a href preserving params with overrides (null removes a key). */
export function buildHref(
  basePath: string,
  params: Record<string, string>,
  overrides: Record<string, string | null> = {},
): string {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  const query = next.toString();
  return query ? `${basePath}?${query}` : basePath;
}
