"use client";

import { useEffect, useState, type ReactNode } from "react";

import { ChipGroup } from "@/features/community/components/chip-group";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { ListSearch } from "@/features/admin/components/ui/list-search";
import { Pager } from "@/features/admin/components/ui/pager";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminGet, type Row } from "@/features/admin/lib/api";
import { useListPage, useListParam } from "@/features/admin/lib/list-url";
import { num, str } from "@/features/admin/lib/row";
import { useAdminList } from "@/features/admin/lib/use-admin-list";
import { ModerationActions } from "@/features/admin/resources/community/moderation-actions";
import { formatNumber } from "@/lib/format";

const PAGE_SIZE = 20;
const STATUSES = ["pending", "approved", "rejected"] as const;
type StatusFilter = (typeof STATUSES)[number];
const DEFAULT_STATUS: StatusFilter = "pending";
const LABELS: Record<StatusFilter, string> = { pending: "در انتظار بررسی", approved: "تأییدشده", rejected: "ردشده" };
const TONES: Record<StatusFilter, Tone> = { pending: "warning", approved: "success", rejected: "danger" };

export const statusBadge = (row: Row): ReactNode => {
  const status = str(row, "status") as StatusFilter;
  return <ToneBadge tone={TONES[status] ?? "neutral"}>{LABELS[status] ?? str(row, "status_label")}</ToneBadge>;
};

interface ModerationQueueProps {
  title: string;
  description: string;
  /** Collection endpoint with a trailing slash, e.g. `community/reviews/`. */
  endpoint: string;
  columns: Column[];
  /** Extra per-row buttons rendered before the moderation buttons. */
  rowActions?: (row: Row, reload: () => void) => ReactNode;
  onRowClick?: (row: Row) => void;
  filters?: ReactNode;
  params?: Record<string, string | undefined>;
  /** Bump to refetch after changes made outside the queue (e.g. inside a detail dialog). */
  refreshKey?: number;
}

/** Moderation inbox shared by reviews, questions and comments: status tabs with live counts, search, paged table. */
export function ModerationQueue({ title, description, endpoint, columns, rowActions, onRowClick, filters, params, refreshKey = 0 }: ModerationQueueProps) {
  const [statusParam, setStatus] = useListParam("status", DEFAULT_STATUS);
  const status = STATUSES.find((value) => value === statusParam) ?? DEFAULT_STATUS;
  const [search, setSearch] = useListParam("search");
  const [page, setPage] = useListPage();
  const [counts, setCounts] = useState<Row>({});
  const { rows, count, loading, reload } = useAdminList(endpoint, { status, search: search || undefined, page: page > 1 ? String(page) : undefined, ...params });

  // Counts refetch whenever a list load finishes, so they follow every approve/reject/delete.
  useEffect(() => {
    if (loading) return;
    let active = true;
    void adminGet(`${endpoint}stats/`).then((result) => active && result.ok && setCounts(result.data));
    return () => { active = false; };
  }, [endpoint, loading]);
  useEffect(() => { if (refreshKey > 0) reload(); }, [refreshKey, reload]);

  const changed = reload;
  const tabs = STATUSES.map((value) => ({ value, label: `${LABELS[value]} (${formatNumber(num(counts, value))})` }));

  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <ChipGroup label="وضعیت" value={status} options={tabs} onChange={setStatus} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <ListSearch value={search} onChange={setSearch} />
        {filters}
      </div>
      <DataTable
        columns={columns} rows={rows} loading={loading} onRowClick={onRowClick} empty="موردی در این بخش نیست."
        actions={(row) => <div className="flex flex-wrap items-center gap-1">{rowActions?.(row, changed)}<ModerationActions row={row} endpoint={endpoint} onChanged={changed} /></div>}
      />
      <Pager page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
    </div>
  );
}
