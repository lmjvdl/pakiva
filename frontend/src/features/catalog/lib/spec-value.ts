import { formatNumber } from "@/lib/format";
import type { ProductDetail } from "@/features/catalog/schemas";

/** Human-readable value of a product attribute (Persian digits, units, yes/no). */
export function specValue(value: ProductDetail["attributes"][number]["value"], unit: string): string {
  if (typeof value === "boolean") return value ? "دارد" : "ندارد";
  if (typeof value === "number") return `${formatNumber(value)} ${unit}`.trim();
  return value ?? "-";
}
