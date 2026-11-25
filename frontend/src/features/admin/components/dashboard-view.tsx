"use client";

import { AlertTriangle, Clock, PackageX, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BarList } from "@/features/admin/components/charts/bar-list";
import { Donut } from "@/features/admin/components/charts/donut";
import { LineChart } from "@/features/admin/components/charts/line-chart";
import { DateRangeBar } from "@/features/admin/components/date-range-bar";
import { Card } from "@/features/admin/components/ui/card";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { defaultRange, rangeParams } from "@/features/admin/lib/range";
import { record, rows as rowsOf, str, num } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";
import { cn } from "@/lib/cn";
import { formatNumber, formatRial } from "@/lib/format";

const attention = [
  { key: "orders_to_process", label: "سفارش در انتظار پردازش", href: "/admin/orders?status=paid", icon: Truck },
  { key: "open_tickets", label: "تیکت باز", href: "/admin/tickets", icon: Clock },
  { key: "overdue_tickets", label: "تیکت خارج از SLA", href: "/admin/tickets?overdue=true", icon: AlertTriangle },
  { key: "low_stock", label: "کالای کم‌موجود", href: "/admin/products?low=true", icon: PackageX },
] as const;

/** Admin home: KPIs vs previous period, action items, trend, status split and top products. */
export function DashboardView() {
  const [range, setRange] = useState(() => defaultRange("30", "day"));
  const params = rangeParams(range);
  const { data, loading } = useAdminRow("reports/overview/", params);
  const top = useAdminRow("reports/products/", params);

  const summary = data ? record(data, "summary") : {};
  const deltas = data ? record(data, "deltas") : {};
  const live = data ? record(data, "live") : {};
  const series = data ? rowsOf(data, "series") : [];
  const byStatus = data ? rowsOf(record(data, "orders"), "by_status") : [];
  const topRows = top.data ? rowsOf(record(top.data, "table"), "rows").slice(0, 6) : [];
  const delta = (key: string): number | null => (typeof deltas[key] === "number" ? (deltas[key] as number) : null);

  return (
    <div>
      <PageHeader title="داشبورد" description="نمای کلی کسب‌وکار در بازه‌ی انتخابی؛ مقایسه با بازه‌ی قبل از همان طول." />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {attention.map(({ key, label, href, icon: Icon }) => {
          const count = num(live, key);
          return (
            <Link key={key} href={href} className={cn("transition-smooth flex items-center gap-3 rounded-card border p-4 hover:-translate-y-0.5 hover:shadow-card", count > 0 ? "border-warning/50 bg-warning/10" : "border-border bg-surface-raised")}>
              <Icon className="size-6 shrink-0 text-fg-muted" />
              <span><b className="block text-lg">{formatNumber(count)}</b><span className="text-xs text-fg-muted">{label}</span></span>
            </Link>
          );
        })}
      </div>
      <DateRangeBar value={range} onChange={setRange} showGranularity />
      <div className={cn("transition-opacity", loading && "opacity-60")}>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="فروش کالا" value={formatRial(num(summary, "revenue"))} delta={delta("revenue")} />
          <StatCard label="سود ناخالص" value={formatRial(num(summary, "profit"))} delta={delta("profit")} hint={`حاشیه ${formatNumber(num(summary, "margin"))}٪`} />
          <StatCard label="سفارش‌ها" value={formatNumber(num(summary, "orders"))} delta={delta("orders")} />
          <StatCard label="کالای فروخته‌شده" value={formatNumber(num(summary, "units"))} delta={delta("units")} />
          <StatCard label="میانگین سبد" value={formatRial(num(summary, "aov"))} />
          <StatCard label="تخفیف داده‌شده" value={formatRial(num(summary, "discount"))} />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="روند فروش و سود" className="lg:col-span-2">
            {series.length > 0 ? (
              <LineChart
                points={series.map((row) => ({ label: str(row, "label"), values: [num(row, "revenue"), num(row, "profit")] }))}
                series={[{ name: "فروش", tone: "primary" }, { name: "سود", tone: "accent" }]}
                format={formatRial}
              />
            ) : <p className="py-10 text-center text-sm text-fg-muted">داده‌ای نیست.</p>}
          </Card>
          <Card title="وضعیت سفارش‌ها">
            <Donut slices={byStatus.map((row) => ({ label: str(row, "label"), value: num(row, "count") }))} />
          </Card>
          <Card title="پرسودترین محصولات" className="lg:col-span-3">
            <BarList items={topRows.map((row) => ({ label: str(row, "title"), value: num(row, "profit") }))} format={formatRial} />
          </Card>
        </div>
      </div>
    </div>
  );
}
