"use client";

import { useEffect, useState } from "react";

import { adminGet, adminGetAny, adminList, withQuery, type Row } from "@/features/admin/lib/api";
import type { OptionsSource } from "@/features/admin/lib/fields";
import { z } from "zod";

export interface Option {
  value: string;
  label: string;
  description?: string;
}

export interface TreeNode {
  id: number;
  name: string;
  children: TreeNode[];
}

export const treeSchema: z.ZodType<TreeNode[]> = z.array(z.lazy((): z.ZodType<TreeNode> => z.object({ id: z.number(), name: z.string(), children: treeSchema })));

function flatten(nodes: TreeNode[], depth = 0): Option[] {
  return nodes.flatMap((node) => [{ value: String(node.id), label: `${"— ".repeat(depth)}${node.name}` }, ...flatten(node.children, depth + 1)]);
}

interface OptionPage {
  options: Option[];
  /** False when the server holds more matches than the loaded ones. */
  complete: boolean;
}

const EMPTY_PAGE: OptionPage = { options: [], complete: true };
/** The largest page the API serves. */
const PAGE_SIZE = 100;
/** Lists up to this size are loaded whole, so nothing is ever missing from a picker; longer ones are searched on the server. */
const MAX_LOADED = 500;

/** First page of a list plus, when the list is not huge, all its other pages. */
async function loadRows(path: string, query: Record<string, string | undefined>): Promise<{ rows: Row[]; complete: boolean }> {
  const fetchPage = (page: number) => adminList(withQuery(path, { ...query, page_size: String(PAGE_SIZE), page: page > 1 ? String(page) : undefined }));
  const first = await fetchPage(1);
  if (!first.ok) return { rows: [], complete: true };
  const { count, results } = first.data;
  if (count <= results.length || count > MAX_LOADED) return { rows: results, complete: count <= results.length };
  const rest = await Promise.all(Array.from({ length: Math.ceil(count / PAGE_SIZE) - 1 }, (_, index) => fetchPage(index + 2)));
  return { rows: [...results, ...rest.flatMap((page) => (page.ok ? page.data.results : []))], complete: rest.every((page) => page.ok) };
}

function toOption(row: Row, valueKey: string, labelKey: string, detailKey?: string): Option {
  const option = { value: String(row[valueKey]), label: String(row[labelKey]) };
  const detail = detailKey ? row[detailKey] : undefined;
  return typeof detail === "string" && detail !== "" && detail !== option.label ? { ...option, description: detail } : option;
}

/** Load select options from an admin endpoint (flat list or category tree) and tell whether they are all of them. */
export function useOptionPage(source: OptionsSource | undefined, search = ""): OptionPage {
  const [page, setPage] = useState<OptionPage>(EMPTY_PAGE);
  const path = source?.path;
  const tree = source?.tree ?? false;
  const valueKey = source?.valueKey ?? "id";
  const labelKey = source?.labelKey ?? "";
  const detailKey = source?.detailKey;
  // Callers pass `source` as an inline object, so depend on its primitive parts; the object itself changes every render.
  const queryKey = JSON.stringify(source?.query ?? {});
  useEffect(() => {
    if (!path) return;
    let active = true;
    const load = tree
      ? adminGetAny(path, treeSchema).then((r) => (r.ok ? { options: flatten(r.data), complete: true } : EMPTY_PAGE))
      : loadRows(path, { search: search || undefined, ...(JSON.parse(queryKey) as Record<string, string>) }).then(({ rows, complete }) => ({
          options: rows.map((row) => toOption(row, valueKey, labelKey, detailKey)), complete,
        }));
    void load.then((next) => active && setPage(next));
    return () => {
      active = false;
    };
  }, [path, tree, valueKey, labelKey, detailKey, queryKey, search]);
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
