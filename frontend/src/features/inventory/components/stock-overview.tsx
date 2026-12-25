"use client";

import { formatNumber, formatToman } from "@/lib/format";
import { StatCard } from "@/features/admin/components/ui/stat-card";
import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import type { Row } from "@/features/admin/lib/api";
import { num } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";

/** Headline warehouse numbers; refetched when `version` changes. */
export function StockOverview({ version }: { version: number }) {
  const showsCost = useCan()(PERMISSIONS.costView);
  const { data } = useAdminRow("inventory/stock/overview/", { v: String(version) });
  const row: Row = data ?? {};
  return (
    <div data-tour="stock-overview" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard label="تعداد کالا" value={formatNumber(num(row, "products"))} />
      <StatCard label="کل موجودی (عدد)" value={formatNumber(num(row, "units"))} />
      {showsCost && <StatCard label="ارزش خرید انبار" value={formatToman(num(row, "cost_value"))} />}
      <StatCard label="ارزش فروش انبار" value={formatToman(num(row, "retail_value"))} />
      <StatCard label="ناموجود" value={formatNumber(num(row, "out_of_stock"))} />
      <StatCard label="کم‌موجودی" value={formatNumber(num(row, "low_stock"))} />
    </div>
  );
}
