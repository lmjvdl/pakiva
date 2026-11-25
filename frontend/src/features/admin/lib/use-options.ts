"use client";

import { useEffect, useState } from "react";

import { adminGetAny, adminList, withQuery } from "@/features/admin/lib/api";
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

/** Load select options from an admin endpoint (flat list or category tree). */
export function useOptions(source: OptionsSource | undefined): Option[] {
  const [options, setOptions] = useState<Option[]>([]);
  const path = source?.path;
  useEffect(() => {
    if (!source || !path) return;
    let active = true;
    const load = source.tree
      ? adminGetAny(path, treeSchema).then((r) => (r.ok ? flatten(r.data) : []))
      : adminList(withQuery(path, { page_size: "100", ...source.query })).then((r) =>
          r.ok ? r.data.results.map((row) => ({ value: String(row[source.valueKey ?? "id"]), label: String(row[source.labelKey]) })) : [],
        );
    void load.then((items) => active && setOptions(items));
    return () => {
      active = false;
    };
  }, [path, source]);
  return options;
}
