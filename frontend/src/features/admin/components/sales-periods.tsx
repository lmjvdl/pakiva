"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Row } from "@/features/admin/lib/api";
import { share, summarizePeriods, toPeriod, type PeriodOrder, type SalesPeriod } from "@/features/admin/lib/sales-periods";
import { cn } from "@/lib/cn";
import { formatNumber, formatToman } from "@/lib/format";

const PAGE = 10;
const orders: { value: PeriodOrder; label: string }[] = [{ value: "newest", label: "جدیدترین" }, { value: "revenue", label: "بیشترین فروش" }, { value: "profit", label: "بیشترین سود" }];

/** One period: its sales as a bar with the profit inside it; opening it shows the rest of the figures. */
function PeriodRow({ period, peak, isBest }: { period: SalesPeriod; peak: number; isBest: boolean }) {
  const loss = period.profit < 0;
  const details = [["سفارش", formatNumber(period.orders)], ["کالا", formatNumber(period.units)], ["بهای خرید", formatToman(period.cost)], ["تخفیف", formatToman(period.discount)]];
  return (
    <li>
      <details className="group/period">
        <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl px-2 py-3 hover:bg-surface-sunken sm:grid-cols-[9rem_minmax(0,1fr)_11rem_1.25rem] [&::-webkit-details-marker]:hidden">
          <span className="text-sm font-bold">
            {period.label}
            {isBest && <span className="ms-2 rounded-full bg-accent px-2 py-0.5 text-[0.65rem] text-accent-fg">بهترین</span>}
          </span>
          <span aria-hidden className="relative h-3 overflow-hidden rounded-full bg-surface-sunken max-sm:order-3 max-sm:col-span-2">
            <span className="absolute inset-y-0 start-0 rounded-full bg-primary/25" style={{ width: `${share(period.revenue, peak)}%` }} />
            <span className="absolute inset-y-0 start-0 rounded-full bg-primary" style={{ width: `${share(period.profit, peak)}%` }} />
          </span>
          <span className="text-end">
            <span className="block text-sm font-black">{formatToman(period.revenue)}</span>
            <span className={cn("block text-xs", loss ? "text-danger" : "text-success")}>{loss ? "زیان" : "سود"} {formatToman(Math.abs(period.profit))} · <bdi>{formatNumber(period.margin)}٪</bdi></span>
          </span>
          <ChevronDown aria-hidden className="transition-smooth size-4 text-fg-muted group-open/period:rotate-180 max-sm:hidden" />
        </summary>
        <dl className="mx-2 mb-3 grid grid-cols-2 gap-3 rounded-xl bg-surface-sunken p-3 text-sm sm:grid-cols-4">
          {details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-fg-muted">{label}</dt><dd className="mt-0.5 font-bold [overflow-wrap:anywhere]">{value}</dd></div>)}
        </dl>
      </details>
    </li>
  );
}

/** Sales of every sub-range as comparable bars instead of a wall of numbers; periods without sales are only counted. */
export function SalesPeriods({ rows }: { rows: Row[] }) {
  const [order, setOrder] = useState<PeriodOrder>("newest");
  const [limit, setLimit] = useState(PAGE);
  const { sorted, best, quiet, average, peak } = summarizePeriods(rows.map(toPeriod), order);
  return (
    <section aria-label="فروش هر بازه" className="rounded-card border border-border bg-surface-raised p-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold">فروش هر بازه</h2>
        <div role="group" aria-label="ترتیب" className="flex gap-1 rounded-full bg-surface-sunken p-1">
          {orders.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={order === value} onClick={() => setOrder(value)} className={cn("transition-smooth min-h-8 rounded-full px-2.5 text-xs whitespace-nowrap sm:px-3", order === value ? "bg-surface-raised font-bold shadow-card" : "text-fg-muted hover:text-fg")}>{label}</button>
          ))}
        </div>
      </header>
      {sorted.length === 0 ? <p className="py-10 text-center text-sm text-fg-muted">در این بازه فروشی ثبت نشده است.</p> : (
        <>
          <p className="mb-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-xs text-fg-muted">
            <span>میانگین هر بازه‌ی دارای فروش: <b className="text-fg">{formatToman(average)}</b></span>
            {quiet > 0 && <span>{formatNumber(quiet)} بازه بدون فروش</span>}
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary/25" />فروش</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" />سود</span>
          </p>
          <ul className="divide-y divide-border">
            {sorted.slice(0, limit).map((period) => <PeriodRow key={period.start} period={period} peak={peak} isBest={period === best && sorted.length > 1} />)}
          </ul>
          {sorted.length > limit && <Button variant="soft" className="mt-3 h-11 w-full" onClick={() => setLimit(limit + PAGE)}>نمایش بیشتر ({formatNumber(sorted.length - limit)})</Button>}
        </>
      )}
    </section>
  );
}
