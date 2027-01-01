"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { applyChanges, type FilterChanges, type FilterValues } from "@/features/catalog/lib/facet-params";

/** Listing filters kept in the query string; changing one returns to the first page. */
export function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const inUrl: FilterValues = Object.fromEntries(useSearchParams());
  // A tick shows at once (and the next one builds on it) while the server is still preparing the list.
  const [values, setValues] = useOptimistic(inUrl);
  const [pending, startTransition] = useTransition();
  const update = (changes: FilterChanges) => {
    const next = applyChanges(values, { ...changes, page: null });
    const query = new URLSearchParams(next).toString();
    startTransition(() => {
      setValues(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  };
  return { values, update, pending };
}
