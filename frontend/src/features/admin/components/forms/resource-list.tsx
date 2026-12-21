"use client";

import { Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { Pager } from "@/features/admin/components/ui/pager";
import type { Row } from "@/features/admin/lib/api";
import { useAdminList } from "@/features/admin/lib/use-admin-list";

const PAGE_SIZE = 20;

interface ResourceListProps {
  endpoint: string;
  /** Columns, or a function of `reload` for columns that edit rows in place and refresh the list. */
  columns: Column[] | ((reload: () => void) => Column[]);
  params?: Record<string, string | undefined>;
  searchable?: boolean;
  onRowClick?: (row: Row) => void;
  filters?: ReactNode;
  /** Called with a page reset when filters change (parent controls `params`). */
  resetKey?: string;
  /** Called whenever a fetch has finished and the rows are on screen. */
  onLoaded?: () => void;
}

/** Search + table + pager over an admin list endpoint (no create/edit chrome). */
export function ResourceList({ endpoint, columns, params, searchable, onRowClick, filters, resetKey = "", onLoaded }: ResourceListProps) {
  const [search, setSearch] = useState("");
  const [pageState, setPageState] = useState({ page: 1, key: resetKey });
  const page = pageState.key === resetKey ? pageState.page : 1;
  const { rows, count, loading, reload } = useAdminList(endpoint, { search: search || undefined, page: page > 1 ? String(page) : undefined, ...params });
  useEffect(() => {
    if (!loading) onLoaded?.();
  }, [loading, onLoaded]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {searchable && (
          <div className="relative min-w-52 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPageState({ page: 1, key: resetKey }); }} placeholder="جستجو..." aria-label="جستجو"
              className="h-10 w-full rounded-xl border border-border bg-surface-raised ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary" />
          </div>
        )}
        {filters}
      </div>
      <DataTable columns={typeof columns === "function" ? columns(reload) : columns} rows={rows} loading={loading} onRowClick={onRowClick} />
      <Pager page={page} count={count} pageSize={PAGE_SIZE} onChange={(next) => setPageState({ page: next, key: resetKey })} />
    </div>
  );
}
