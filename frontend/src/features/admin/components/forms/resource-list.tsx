"use client";

import { useEffect, type ReactNode } from "react";

import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { ListSearch } from "@/features/admin/components/ui/list-search";
import { Pager } from "@/features/admin/components/ui/pager";
import type { Row } from "@/features/admin/lib/api";
import { useListPage, useListParam } from "@/features/admin/lib/list-url";
import { useLiveReload } from "@/features/admin/lib/realtime/use-live-version";
import { useListScroll } from "@/features/admin/lib/use-list-scroll";
import { useAdminList } from "@/features/admin/lib/use-admin-list";

const PAGE_SIZE = 20;

interface ResourceListProps {
  endpoint: string;
  /** Columns, or a function of `reload` for columns that edit rows in place and refresh the list. */
  columns: Column[] | ((reload: () => void) => Column[]);
  params?: Record<string, string | undefined>;
  searchable?: boolean;
  onRowClick?: (row: Row) => void;
  /** Buttons at the end of each row. */
  actions?: (row: Row, reload: () => void) => ReactNode;
  actionsWidth?: number;
  /** Rows shown with a grey background. */
  isMuted?: (row: Row) => boolean;
  filters?: ReactNode;
  /** Called whenever a fetch has finished and the rows are on screen. */
  onLoaded?: () => void;
}

/** Search + table + pager over an admin list endpoint (no create/edit chrome). */
export function ResourceList({ endpoint, columns, params, searchable, onRowClick, actions, actionsWidth, isMuted, filters, onLoaded }: ResourceListProps) {
  const [search, setSearch] = useListParam("search");
  const [page, setPage] = useListPage();
  const { rows, count, loading, reload } = useAdminList(endpoint, { search: search || undefined, page: page > 1 ? String(page) : undefined, ...params });
  useLiveReload(reload);
  useListScroll(!loading);
  useEffect(() => {
    if (!loading) onLoaded?.();
  }, [loading, onLoaded]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {searchable && <ListSearch value={search} onChange={setSearch} />}
        {filters}
      </div>
      <DataTable columns={typeof columns === "function" ? columns(reload) : columns} rows={rows} loading={loading} onRowClick={onRowClick} actions={actions && ((row) => actions(row, reload))} actionsWidth={actionsWidth} isMuted={isMuted} />
      <Pager page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
    </div>
  );
}
