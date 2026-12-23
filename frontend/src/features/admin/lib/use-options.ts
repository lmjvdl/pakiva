"use client";

import { useEffect, useState } from "react";

import { adminGet, adminGetAny, adminList, withQuery } from "@/features/admin/lib/api";
import type { OptionsSource } from "@/features/admin/lib/fields";
import { z } from "zod";

export interface Option {
  value: string;
  label: string;
}

interface TreeNode {
  id: number;
  name: string;
  children: TreeNode[];
}

const treeSchema: z.ZodType<TreeNode[]> = z.array(z.lazy((): z.ZodType<TreeNode> => z.object({ id: z.number(), name: z.string(), children: treeSchema })));

function flatten(nodes: TreeNode[], depth = 0): Option[] {
  return nodes.flatMap((node) => [{ value: String(node.id), label: `${"— ".repeat(depth)}${node.name}` }, ...flatten(node.children, depth + 1)]);
}

interface OptionPage {
  options: Option[];
  /** False when the server holds more matches than the loaded page. */
  complete: boolean;
}

const EMPTY_PAGE: OptionPage = { options: [], complete: true };

/** Load select options from an admin endpoint (flat list or category tree) and tell whether they are all of them. */
export function useOptionPage(source: OptionsSource | undefined, search = ""): OptionPage {
  const [page, setPage] = useState<OptionPage>(EMPTY_PAGE);
  const path = source?.path;
  const tree = source?.tree ?? false;
  const valueKey = source?.valueKey ?? "id";
  const labelKey = source?.labelKey ?? "";
  // Callers pass `source` as an inline object, so depend on its primitive parts; the object itself changes every render.
  const queryKey = JSON.stringify(source?.query ?? {});
  useEffect(() => {
    if (!path) return;
    let active = true;
    const load = tree
      ? adminGetAny(path, treeSchema).then((r) => (r.ok ? { options: flatten(r.data), complete: true } : EMPTY_PAGE))
      : adminList(withQuery(path, { page_size: "30", search: search || undefined, ...(JSON.parse(queryKey) as Record<string, string>) })).then((r) =>
          r.ok
            ? { options: r.data.results.map((row) => ({ value: String(row[valueKey]), label: String(row[labelKey]) })), complete: r.data.count <= r.data.results.length }
            : EMPTY_PAGE,
        );
    void load.then((next) => active && setPage(next));
    return () => {
      active = false;
    };
  }, [path, tree, valueKey, labelKey, queryKey, search]);
  return page;
}

/** The loaded options alone, for callers whose lists are short. */
export function useOptions(source: OptionsSource | undefined, search = ""): Option[] {
  return useOptionPage(source, search).options;
}

/** Resolve display labels for selected ids that are not part of the currently loaded options. */
export function useOptionLabels(source: OptionsSource | undefined, ids: string[], known: Option[]): Record<string, string> {
  const [fetched, setFetched] = useState<Record<string, string>>({});
  const path = source?.path;
  const labelKey = source?.labelKey;
  // A detail page can only be looked up by its id.
  const byId = (source?.valueKey ?? "id") === "id";
  const knownIds = new Set(known.map((option) => option.value));
  const missing = ids.filter((id) => !knownIds.has(id) && !(id in fetched));
  const missingKey = missing.join(",");
  useEffect(() => {
    if (!path || !labelKey || !missingKey || !byId || source?.tree) return;
    let active = true;
    void Promise.all(
      missingKey.split(",").map((id) => adminGet(`${path}${id}/`).then((r) => [id, r.ok ? String(r.data[labelKey]) : id] as const)),
    ).then((pairs) => active && setFetched((prev) => ({ ...prev, ...Object.fromEntries(pairs) })));
    return () => {
      active = false;
    };
  }, [path, labelKey, missingKey, byId, source?.tree]);
  return { ...fetched, ...Object.fromEntries(known.map((option) => [option.value, option.label])) };
}
