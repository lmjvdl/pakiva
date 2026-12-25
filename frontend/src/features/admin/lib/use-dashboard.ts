"use client";

import { useState } from "react";

import { useCan } from "@/features/admin/lib/access-context";
import { PERMISSIONS } from "@/features/admin/lib/permissions";
import { defaultRange, rangeParams } from "@/features/admin/lib/range";
import { useRealtime } from "@/features/admin/lib/realtime/context";
import { useLiveVersion } from "@/features/admin/lib/realtime/use-live-version";
import { record, rows as rowsOf } from "@/features/admin/lib/row";
import { useAdminRow } from "@/features/admin/lib/use-admin-row";

const TOP_PRODUCTS = 6;
const RECENT_ORDERS = "6";

/** Data of the dashboard, limited to what this staff member may see: nothing else is even requested. */
export function useDashboard() {
  const can = useCan();
  const showsSales = can(PERMISSIONS.profitView);
  const [range, setRange] = useState(() => defaultRange("30", "day"));
  const params = rangeParams(range);
  const { snapshot } = useRealtime();
  const orders = useLiveVersion("/admin/orders");
  const overview = useAdminRow(showsSales ? "reports/overview/" : null, params, orders);
  const top = useAdminRow(showsSales ? "reports/products/" : null, params, orders);
  const recent = useAdminRow(can(PERMISSIONS.orderView) ? "orders/orders/" : null, { page_size: RECENT_ORDERS }, orders);

  const data = overview.data ?? {};
  const deltas = record(data, "deltas");
  return {
    can, showsSales, range, setRange,
    loading: overview.loading,
    live: snapshot ?? record(data, "live"),
    summary: record(data, "summary"),
    delta: (key: string): number | null => (typeof deltas[key] === "number" ? deltas[key] : null),
    series: rowsOf(data, "series"),
    statuses: rowsOf(record(data, "orders"), "by_status"),
    community: record(data, "community"),
    topProducts: rowsOf(record(top.data ?? {}, "table"), "rows").slice(0, TOP_PRODUCTS),
    recentOrders: recent.data ? rowsOf(recent.data, "results") : null,
  };
}

export type Dashboard = ReturnType<typeof useDashboard>;
