import type { Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";

/** One sub-range (day, week, month or year) of the sales report. */
export interface SalesPeriod {
  start: string;
  label: string;
  revenue: number;
  profit: number;
  cost: number;
  discount: number;
  margin: number;
  orders: number;
  units: number;
}

export type PeriodOrder = "newest" | "revenue" | "profit";

export const toPeriod = (row: Row): SalesPeriod => ({
  start: str(row, "start"), label: str(row, "label"), revenue: num(row, "revenue"), profit: num(row, "profit"), cost: num(row, "cost"),
  discount: num(row, "discount"), margin: num(row, "margin"), orders: num(row, "orders"), units: num(row, "units"),
});

const isQuiet = (period: SalesPeriod): boolean => period.orders === 0 && period.units === 0 && period.revenue === 0 && period.cost === 0;

/** Periods with sales in the chosen order, how many had none, and the figures worth pointing out. */
export function summarizePeriods(periods: SalesPeriod[], order: PeriodOrder) {
  const sold = periods.filter((period) => !isQuiet(period));
  const sorted = [...sold].sort((a, b) => (order === "newest" ? b.start.localeCompare(a.start) : b[order] - a[order]));
  const best = sold.reduce<SalesPeriod | null>((top, period) => (top === null || period.revenue > top.revenue ? period : top), null);
  const revenue = sold.reduce((sum, period) => sum + period.revenue, 0);
  return { sorted, best, quiet: periods.length - sold.length, average: sold.length > 0 ? Math.round(revenue / sold.length) : 0, peak: Math.max(1, best?.revenue ?? 0) };
}

/** Width of a bar in percent of the best period; a loss has no bar. */
export const share = (value: number, peak: number): number => Math.min(100, Math.max(0, (value / peak) * 100));
