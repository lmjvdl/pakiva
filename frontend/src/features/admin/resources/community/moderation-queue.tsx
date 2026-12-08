"use client";

import { Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { ChipGroup } from "@/features/community/components/chip-group";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { Pager } from "@/features/admin/components/ui/pager";
import { ToneBadge, type Tone } from "@/features/admin/components/ui/tone-badge";
import { adminGet, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { useAdminList } from "@/features/admin/lib/use-admin-list";
import { ModerationActions } from "@/features/admin/resources/community/moderation-actions";
import { formatNumber } from "@/lib/format";

const PAGE_SIZE = 20;
const STATUSES = ["pending", "approved", "rejected"] as const;
type StatusFilter = (typeof STATUSES)[number];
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
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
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
        <ChipGroup label="وضعیت" value={status} options={tabs} onChange={(value) => { setStatus(value); setPage(1); }} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="جستجو..." aria-label="جستجو"
            className="h-10 w-full rounded-xl border border-border bg-surface-raised ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary" />
        </div>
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
