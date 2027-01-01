"use client";

import { useEffect, useState } from "react";

import { adminGetAny, type Row } from "@/features/admin/lib/api";
import { adminListAll } from "@/features/admin/lib/api-all";
import { categoryBranch } from "@/features/admin/lib/category-trail";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";
import { listErrors } from "@/features/admin/lib/server-errors";
import { treeSchema, type TreeNode } from "@/features/admin/lib/use-options";

export interface AttributeDef {
  id: number;
  name: string;
  kind: string;
  unit: string;
  options: { id: number; value: string }[];
  /** Categories it was made for (their sub-categories included); empty for an attribute of every product. */
  categories: number[];
}

/** One row of the specs table: an attribute and its value as typed. */
export interface SpecDraft {
  attribute: number;
  value: string;
}

const toDef = (row: Row): AttributeDef => ({
  id: num(row, "id"), name: str(row, "name"), kind: str(row, "kind"), unit: str(row, "unit"),
  categories: Array.isArray(row.categories) ? row.categories.map(Number) : [],
  options: rowsOf(row, "options").map((option) => ({ id: num(option, "id"), value: str(option, "value") })),
});

function savedValue(row: Row): string {
  if (row.option) return String(row.option);
  if (row.value_number !== null && row.value_number !== undefined && str(row, "value_number") !== "") return String(Number(row.value_number));
  if (typeof row.value_bool === "boolean") return String(row.value_bool);
  return str(row, "value_text");
}

export const specsFrom = (product: Row): SpecDraft[] => rowsOf(product, "attribute_values").map((row) => ({ attribute: num(row, "attribute"), value: savedValue(row) }));

function toPayload(def: AttributeDef, value: string): Record<string, number | string | boolean> {
  if (def.kind === "choice") return { attribute: def.id, option: Number(value) };
  if (def.kind === "number") return { attribute: def.id, value_number: Number(value) };
  if (def.kind === "boolean") return { attribute: def.id, value_bool: value === "true" };
  return { attribute: def.id, value_text: value };
}

/** Unsaved specs table of a product. Rows left empty are dropped on save, like rows removed with the delete button. */
export function useAttributesDraft(row: Row) {
  const [defs, setDefs] = useState<AttributeDef[] | null>(null);
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [specs, setSpecs] = useState<SpecDraft[]>(() => specsFrom(row));
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    let active = true;
    void adminListAll("catalog/attributes/").then((list) => active && list && setDefs(list.map(toDef)));
    void adminGetAny("catalog/categories/tree/", treeSchema).then((result) => active && result.ok && setTree(result.data));
    return () => {
      active = false;
    };
  }, []);

  const change = (next: SpecDraft[]) => {
    setSpecs(next);
    setErrors({});
    setDirty(true);
  };
  const filled = specs.flatMap((spec) => {
    const def = defs?.find((item) => item.id === spec.attribute);
    return def && spec.value.trim() !== "" ? [{ def, value: spec.value }] : [];
  });
  return {
    defs, specs, errors, dirty,
    setValue: (attribute: number, value: string) => change(
      specs.some((spec) => spec.attribute === attribute)
        ? specs.map((spec) => (spec.attribute === attribute ? { attribute, value } : spec))
        : [...specs, { attribute, value }],
    ),
    /** Attributes made for this category or one above it. */
    defsOf: (category: number): AttributeDef[] => {
      const branch = new Set(categoryBranch(tree, category).map((node) => node.id));
      return (defs ?? []).filter((def) => def.categories.some((id) => branch.has(id)));
    },
    add: (attribute: number) => change([...specs, { attribute, value: "" }]),
    remove: (attribute: number) => change(specs.filter((spec) => spec.attribute !== attribute)),
    payload: () => (dirty ? { attributes: filled.map(({ def, value }) => toPayload(def, value)) } : {}),
    showErrors: (serverErrors: unknown) => {
      const { items } = listErrors(serverErrors, "attributes");
      setErrors(Object.fromEntries(filled.flatMap(({ def }, index) => (items[index] ? [[def.id, items[index]]] : []))));
    },
    reset: (saved: Row) => {
      setSpecs(specsFrom(saved));
      setErrors({});
      setDirty(false);
    },
  };
}

export type AttributesDraft = ReturnType<typeof useAttributesDraft>;
