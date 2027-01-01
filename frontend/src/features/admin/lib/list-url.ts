import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";

import { isFilterKey, type FilterChanges, type FilterValues } from "@/features/catalog/lib/facet-params";

const PAGE_KEY = "page";
const storageKey = (path: string) => `admin-list:${path}`;

/**
 * Update the current list's query string in place (null removes a key). The native history call is synced with
 * `useSearchParams` by Next.js and needs no server round trip, so leaving the list and coming back restores it.
 */
function writeListQuery(changes: Record<string, string | null>): void {
  const query = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) query.delete(key);
    else query.set(key, value);
  }
  const search = query.toString();
  window.history.replaceState(null, "", search ? `${window.location.pathname}?${search}` : window.location.pathname);
}

/** A list filter kept in the URL. Changing it goes back to the first page. */
export function useListParam(name: string, fallback = ""): [string, (value: string) => void] {
  const value = useSearchParams().get(name) ?? fallback;
  const setValue = useCallback((next: string) => writeListQuery({ [name]: next === fallback ? null : next, [PAGE_KEY]: null }), [name, fallback]);
  return [value, setValue];
}

/** The product filters (brand, color, price, attributes...) kept in the list's URL. */
export function useListFilters(): [FilterValues, (changes: FilterChanges) => void] {
  const entries = Array.from(useSearchParams()).filter(([key]) => isFilterKey(key));
  const setValues = useCallback((changes: FilterChanges) => {
    writeListQuery({ ...Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value || null])), [PAGE_KEY]: null });
  }, []);
  return [Object.fromEntries(entries), setValues];
}

const writePage = (page: number) => writeListQuery({ [PAGE_KEY]: page > 1 ? String(page) : null });

/** The list's page number kept in the URL; also remembers the list's query for `listHref`. */
export function useListPage(): [number, (page: number) => void] {
  const pathname = usePathname();
  const params = useSearchParams();
  const search = params.toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(pathname), search);
    } catch {
      // Storage may be blocked; links then lead to the first page.
    }
  }, [pathname, search]);
  const page = Number(params.get(PAGE_KEY));
  return [Number.isInteger(page) && page > 1 ? page : 1, writePage];
}

/** Step back when the requested page no longer exists, e.g. after deleting its last row. False when the request was not for a later page. */
export function leaveMissingPage(url: string): boolean {
  const page = Number(new URLSearchParams(url.split("?")[1]).get(PAGE_KEY));
  if (!(page > 1)) return false;
  writePage(page - 1);
  return true;
}

/** The list's address with the page and filters it was last seen with in this tab. */
export function listHref(path: string): string {
  try {
    const search = sessionStorage.getItem(storageKey(path));
    return search ? `${path}?${search}` : path;
  } catch {
    return path;
  }
}
