"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { Donut } from "@/features/admin/components/charts/donut";
import { LineChart } from "@/features/admin/components/charts/line-chart";
import { DateRangeBar } from "@/features/admin/components/date-range-bar";
import { SalesPeriods } from "@/features/admin/components/sales-periods";
import { Card } from "@/features/admin/components/ui/card";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { downloadUrl } from "@/features/admin/lib/api";
import { formatCell, formatSummary } from "@/features/admin/lib/format-cell";
import { defaultRange, rangeParams } from "@/features/admin/lib/range";
import { bool, record, rows as rowsOf, str, num } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";
import type { ReportConfig } from "@/features/admin/resources/reports";
import { formatNumber, formatToman } from "@/lib/format";

/** Generic report screen: range bar, KPI tiles, optional chart/donut, table and CSV export. */
export function ReportPage({ config }: { config: ReportConfig }) {
  const [range, setRange] = useState(() => defaultRange("30", "day"));
  const useRange = config.dateRange !== false;
  const params = useRange ? rangeParams(range) : {};
  const { data, loading } = useAdminRow(`reports/${config.id}/`, params);

  const summary = data ? record(data, "summary") : {};
  const table = data ? record(data, "table") : {};
  const columns: Column[] = rowsOf(table, "columns").map((column) => ({
    key: str(column, "key"), label: str(column, "label"),
    render: (row) => formatCell(str(column, "key"), row[str(column, "key")]),
  }));
  const tableRows = rowsOf(table, "rows");
  const series = data ? rowsOf(data, "series") : [];
  const byStatus = data ? rowsOf(data, "by_status") : [];

  return (
    <div>
      <PageHeader
        title={config.title}
        actions={
          <a href={downloadUrl(`reports/${config.id}/`, { ...params, export: "csv" })} className="transition-smooth flex h-11 items-center gap-2 rounded-xl bg-primary-soft px-4 text-sm font-medium text-primary-ink hover:bg-surface-sunken">
            <Download className="size-4" />خروجی CSV
          </a>
        }
      />
      {useRange && <DateRangeBar value={range} onChange={setRange} showGranularity={config.granularity} />}
      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {config.summary.length > 0 && (
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {config.summary.map((item) => <StatCard key={item.key} label={item.label} value={formatSummary(summary[item.key], item.format)} />)}
          </div>
        )}
        {config.chart === "timeseries" && series.length > 0 && (
          <Card title="روند فروش و سود" className="mb-4">
            <LineChart
              points={series.map((row) => ({ label: str(row, "label"), values: [num(row, "revenue"), num(row, "profit")] }))}
              series={[{ name: "فروش", tone: "primary" }, { name: "سود", tone: "accent" }]}
              format={formatToman}
            />
          </Card>
        )}
        {config.statusDonut && byStatus.length > 0 && (
          <Card title="به تفکیک وضعیت" className="mb-4">
            <Donut slices={byStatus.map((row) => ({ label: str(row, "label"), value: num(row, "count") }))} />
          </Card>
        )}
        {config.chart === "timeseries" && data ? <SalesPeriods rows={series} /> : <DataTable columns={columns} rows={tableRows} loading={loading} rowKey="__none" />}
        {data && bool(data, "truncated") && <p className="mt-2 text-xs text-fg-muted">{formatNumber(tableRows.length)} ردیف نخست نمایش داده شد.</p>}
      </div>
    </div>
  );
}
