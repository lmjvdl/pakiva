import { formatNumber, formatToman } from "@/lib/format";
import type { PriceHint } from "@/features/admin/components/ui/inline-price-cell";
import type { Row } from "@/features/admin/lib/api";
import { num, rows as rowsOf, str } from "@/features/admin/lib/row";

export type PriceField = "price" | "cost_price";

interface ColorAmounts {
  name: string;
  priceDelta: number;
  costDelta: number;
}

const colorsOf = (row: Row): ColorAmounts[] =>
  rowsOf(row, "variants").map((variant) => ({ name: str(variant, "variant_label"), priceDelta: num(variant, "price_delta"), costDelta: num(variant, "cost_delta") }));

/** Profit of one unit sold at `price` (the active discount applied) bought at `cost`. */
function unitProfit(row: Row, price: number, cost: number): number {
  const discounted = num(row, "final_price") < num(row, "price");
  const final = discounted ? price - Math.floor((price * num(row, "discount_percent")) / 100) : price;
  return final - cost;
}

const profitText = (profit: number, worst: boolean): string => `${profit < 0 ? "زیان" : worst ? "کمترین سود" : "سود"} هر واحد: ${formatToman(Math.abs(profit))}`;

/**
 * Feedback while editing a price. A color's amounts are the product's plus a fixed difference, so the edit moves every
 * color too; each color that differs from the product is listed with where it will end up.
 */
export function profitHint(row: Row, field: PriceField, draft: number): PriceHint {
  const price = field === "price" ? draft : num(row, "price");
  const cost = field === "cost_price" ? draft : num(row, "cost_price");
  const colors = colorsOf(row);
  const profits = [unitProfit(row, price, cost), ...colors.map((color) => unitProfit(row, Math.max(0, price + color.priceDelta), Math.max(0, cost + color.costDelta)))];
  const notes = colors.length === 0 ? [] : colors.every((color) => color.priceDelta === 0 && color.costDelta === 0)
    ? [`این تغییر برای هر ${formatNumber(colors.length)} تنوع و رنگ محصول اعمال می‌شود.`]
    : colors.map((color) => `${color.name}: ${formatToman(Math.max(0, field === "price" ? price + color.priceDelta : cost + color.costDelta))}`);
  const lowest = Math.min(...profits);
  return { text: profitText(lowest, colors.length > 0), tone: lowest < 0 ? "danger" : "success", notes };
}
