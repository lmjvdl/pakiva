import type { Row } from "@/features/admin/lib/api";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";

/** What a product's stock is divided by. */
export type VariantMode = "color" | "option" | "both";

/** A signed difference from the product's own amount, edited as direction + absolute Toman amount. */
export interface DeltaDraft {
  open: boolean;
  /** -1 when this unit is cheaper than the product. */
  sign: 1 | -1;
  /** Digits of the absolute difference; empty means no difference. */
  amount: string;
}

/** One sellable unit being edited. */
export interface UnitDraft {
  key: string;
  /** Existing variant this row edits; keeps its carts and orders attached when it is renamed. */
  id: number | null;
  color: number | null;
  stock: string;
  price: DeltaDraft;
  cost: DeltaDraft;
}

/** A variety with its units: one per color, or a single colorless one. Color-only products use one unnamed group. */
export interface GroupDraft {
  key: string;
  name: string;
  units: UnitDraft[];
}

export const noDelta: DeltaDraft = { open: false, sign: 1, amount: "" };
const deltaFrom = (value: number): DeltaDraft => ({ open: value !== 0, sign: value < 0 ? -1 : 1, amount: String(Math.abs(value)) });
const deltaValue = (delta: DeltaDraft): number => (delta.open ? delta.sign * Number(delta.amount || 0) : 0);

let lastKey = 0;
const nextKey = (): string => `new-${(lastKey += 1)}`;

export const newUnit = (color: number | null = null): UnitDraft => ({ key: nextKey(), id: null, color, stock: "0", price: noDelta, cost: noDelta });
export const newGroup = (units: UnitDraft[] = [newUnit()]): GroupDraft => ({ key: nextKey(), name: "", units });
/** Another variety with the same colors and nothing in stock yet. */
export const copyGroup = (group: GroupDraft): GroupDraft => newGroup(group.units.map((unit) => ({ ...newUnit(unit.color), price: unit.price, cost: unit.cost })));

export function groupsFrom(product: Row): GroupDraft[] {
  const groups = new Map<string, GroupDraft>();
  for (const variant of rowsOf(product, "variants")) {
    const name = str(variant, "option_name");
    const group = groups.get(name) ?? { key: `saved-${str(variant, "id")}`, name, units: [] };
    group.units.push({
      key: str(variant, "id"), id: num(variant, "id"), color: num(variant, "color") || null, stock: String(num(variant, "stock")),
      price: deltaFrom(num(variant, "price_delta")), cost: deltaFrom(num(variant, "cost_delta")),
    });
    groups.set(name, group);
  }
  return [...groups.values()];
}

/** How the saved product is divided, or null when it is a single undivided item. */
export function modeOf(groups: GroupDraft[]): VariantMode | null {
  const first = groups[0];
  if (!first) return null;
  if (!first.name) return "color";
  return first.units.some((unit) => unit.color !== null) ? "both" : "option";
}

const stockOf = (units: UnitDraft[]): number => units.reduce((sum, unit) => sum + (Number(unit.stock) || 0), 0);
export const totalStock = (groups: GroupDraft[]): number => groups.reduce((sum, group) => sum + stockOf(group.units), 0);

/** One unit holding the stock of all the given ones. */
const mergeUnits = (units: UnitDraft[], color: number | null): UnitDraft => ({ ...(units[0] ?? newUnit()), color, stock: String(stockOf(units)) });

/** Carry what is already entered over to another way of dividing the product, without losing any stock. */
export function changeMode(groups: GroupDraft[], from: VariantMode | null, to: VariantMode, colorName: (id: number) => string): GroupDraft[] {
  if (from === to) return groups;
  if (from === null || groups.length === 0) return [newGroup()];
  if (to === "both") return groups;
  if (to === "option") {
    if (from === "both") return groups.map((group) => ({ ...group, units: [mergeUnits(group.units, null)] }));
    return groups.flatMap((group) => group.units.map((unit) => ({ key: unit.key, name: unit.color === null ? "" : colorName(unit.color), units: [{ ...unit, color: null }] })));
  }
  const byColor = new Map<number | string, UnitDraft[]>();
  for (const unit of groups.flatMap((group) => group.units)) {
    const key = unit.color ?? unit.key;
    byColor.set(key, [...(byColor.get(key) ?? []), unit]);
  }
  return [{ ...newGroup([...byColor.values()].map((units) => mergeUnits(units, units[0]?.color ?? null))) }];
}

/** Why the draft cannot be saved yet, or null when it is complete. */
export function draftProblem(groups: GroupDraft[], mode: VariantMode): string | null {
  const units = groups.flatMap((group) => group.units);
  const names = groups.map((group) => group.name.trim());
  if (mode !== "color" && names.some((name) => name === "")) return "نام همه‌ی تنوع‌ها را بنویسید.";
  if (mode !== "color" && new Set(names).size !== names.length) return "نام دو تنوع یکسان است.";
  if (mode !== "option" && units.some((unit) => unit.color === null)) return "رنگ همه‌ی ردیف‌ها را انتخاب کنید.";
  if (units.some((unit) => !/^\d+$/.test(unit.stock))) return "موجودی همه‌ی ردیف‌ها را وارد کنید.";
  return null;
}

/** Rows in the shape the product API expects, in display order. */
export const variantsPayload = (groups: GroupDraft[], mode: VariantMode) =>
  groups.flatMap((group) => group.units.map((unit) => ({
    ...(unit.id === null ? {} : { id: unit.id }),
    option_name: mode === "color" ? "" : group.name.trim(), color: mode === "option" ? null : unit.color,
    stock: Number(unit.stock), price_delta: deltaValue(unit.price), cost_delta: deltaValue(unit.cost),
  })));
