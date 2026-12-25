import { Delta } from "@/features/admin/components/ui/stat-card";
import { num } from "@/features/admin/lib/row";
import type { Dashboard } from "@/features/admin/lib/use-dashboard";
import { formatNumber, formatToman } from "@/lib/format";

/** Figures of the period in one ruled strip, so they are read as one row and not as separate cards. */
export function KpiStrip({ summary, delta }: Pick<Dashboard, "summary" | "delta">) {
  const figures = [
    { label: "فروش کالا", value: formatToman(num(summary, "revenue")), change: delta("revenue") },
    { label: `سود ناخالص (حاشیه ${formatNumber(num(summary, "margin"))}٪)`, value: formatToman(num(summary, "profit")), change: delta("profit") },
    { label: "سفارش‌ها", value: formatNumber(num(summary, "orders")), change: delta("orders") },
    { label: "کالای فروخته‌شده", value: formatNumber(num(summary, "units")), change: delta("units") },
    { label: "میانگین سبد", value: formatToman(num(summary, "aov")), change: null },
    { label: "تخفیف داده‌شده", value: formatToman(num(summary, "discount")), change: null },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border sm:grid-cols-3">
      {figures.map(({ label, value, change }) => (
        <div key={label} className="flex flex-col gap-1 bg-surface-raised px-4 py-3">
          <dt className="text-xs text-fg-muted">{label}</dt>
          <dd className="flex flex-wrap items-baseline gap-x-2 text-lg font-black">{value}<Delta value={change} /></dd>
        </div>
      ))}
    </dl>
  );
}
