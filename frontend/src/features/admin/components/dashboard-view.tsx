"use client";

import { BarList } from "@/features/admin/components/charts/bar-list";
import { LineChart } from "@/features/admin/components/charts/line-chart";
import { CommunityCards } from "@/features/admin/components/dashboard/community-cards";
import { KpiStrip } from "@/features/admin/components/dashboard/kpi-strip";
import { QuickActions } from "@/features/admin/components/dashboard/quick-actions";
import { RecentOrders } from "@/features/admin/components/dashboard/recent-orders";
import { TaskList } from "@/features/admin/components/dashboard/task-list";
import { DateRangeBar } from "@/features/admin/components/date-range-bar";
import { Card } from "@/features/admin/components/ui/card";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { num, str } from "@/features/admin/lib/row";
import { useDashboard } from "@/features/admin/lib/use-dashboard";
import { visibleWorkItems } from "@/features/admin/lib/work-items";
import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/format";

/** Admin home as a shopkeeper's desk: the to-do list stays at hand on one side, the books are open on the other. */
export function DashboardView() {
  const { can, showsSales, range, setRange, loading, live, summary, delta, series, statuses, community, topProducts, recentOrders } = useDashboard();
  return (
    <div>
      <PageHeader title="داشبورد" actions={<QuickActions can={can} />} />
      <div className="grid items-start gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-20"><TaskList items={visibleWorkItems(can)} live={live} /></div>
        <div className="grid min-w-0 gap-4">
          {showsSales && (
            <>
              <div className="-mb-4"><DateRangeBar value={range} onChange={setRange} showGranularity /></div>
              <div className={cn("grid gap-4 transition-opacity", loading && "opacity-60")}>
                <KpiStrip summary={summary} delta={delta} />
                <Card title="روند فروش و سود">
                  {series.length > 0 ? (
                    <LineChart
                      points={series.map((row) => ({ label: str(row, "label"), values: [num(row, "revenue"), num(row, "profit")] }))}
                      series={[{ name: "فروش", tone: "primary" }, { name: "سود", tone: "accent" }]}
                      format={formatToman}
                    />
                  ) : <p className="py-10 text-center text-sm text-fg-muted">در این بازه فروشی ثبت نشده است.</p>}
                </Card>
              </div>
            </>
          )}
          {recentOrders && <RecentOrders orders={recentOrders} />}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {topProducts.length > 0 && <Card title="پرسودترین محصولات"><BarList items={topProducts.map((row) => ({ label: str(row, "title"), value: num(row, "profit") }))} format={formatToman} /></Card>}
            {statuses.length > 0 && <Card title="وضعیت سفارش‌ها در این بازه"><BarList items={statuses.map((row) => ({ label: str(row, "label"), value: num(row, "count") }))} /></Card>}
            <CommunityCards community={community} />
          </div>
        </div>
      </div>
    </div>
  );
}
