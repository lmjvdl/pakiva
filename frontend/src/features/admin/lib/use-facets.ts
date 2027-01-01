"use client";

import { useEffect, useState } from "react";

import { adminGetAny, withQuery } from "@/features/admin/lib/api";
import { facetsSchema, type Facets } from "@/features/catalog/schemas";

const NO_FACETS: Facets = { price: { min: null, max: null }, brands: [], colors: [], attributes: [] };

/** Filters available for a staff product list, counted with the list's own params. The previous ones stay until the new ones arrive. */
export function useFacets(endpoint: string, params: Record<string, string | undefined>): Facets {
  const [facets, setFacets] = useState<Facets>(NO_FACETS);
  const url = withQuery(`${endpoint}facets/`, params);
  useEffect(() => {
    let active = true;
    void adminGetAny(url, facetsSchema).then((result) => active && result.ok && setFacets(result.data));
    return () => {
      active = false;
    };
  }, [url]);
  return facets;
}
