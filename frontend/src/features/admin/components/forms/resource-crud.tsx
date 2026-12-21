"use client";

import { Plus, Search } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ConfirmButton } from "@/features/admin/components/ui/confirm-button";
import { DataTable, type Column } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { Pager } from "@/features/admin/components/ui/pager";
import { ResourceForm } from "@/features/admin/components/forms/resource-form";
import { adminAction, type Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { useAdminList } from "@/features/admin/lib/use-admin-list";

const PAGE_SIZE = 20;

interface ResourceCrudProps {
  title: string;
  description?: string;
  endpoint: string;
  columns: Column[];
  fields: FieldDef[];
  searchable?: boolean;
  /** Extra row actions rendered before edit/delete. */
  extraActions?: (row: Row, reload: () => void) => ReactNode;
  readOnly?: boolean;
  /** Read-only lists: called when a row is clicked (e.g. to open a detail dialog). */
  onRowOpen?: (row: Row) => void;
  canCreate?: boolean;
  canDelete?: boolean;
  filters?: ReactNode;
  filterParams?: Record<string, string | undefined>;
  wide?: boolean;
  header?: ReactNode;
  /** Extra controls placed next to the add button (e.g. a guide button). */
  actionsBefore?: ReactNode;
  /** `data-tour` value for the add button, so a guided tour can point at it. */
  addTourId?: string;
}

/** List + modal create/edit + delete for any admin collection endpoint. */
export function ResourceCrud({
  title, description, endpoint, columns, fields, searchable, extraActions, readOnly, onRowOpen, canCreate = true, canDelete = true,
  filters, filterParams, wide, header, actionsBefore, addTourId,
}: ResourceCrudProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const { rows, count, loading, reload } = useAdminList(endpoint, {
    search: search || undefined, page: page > 1 ? String(page) : undefined, ...filterParams,
  });

  const close = () => setEditing(null);
  const saved = () => {
    close();
    reload();
  };

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            {actionsBefore}
            {!readOnly && canCreate && <Button data-tour={addTourId} onClick={() => setEditing("new")}><Plus className="size-4" />افزودن</Button>}
          </>
        }
      />
      {header}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {searchable && (
          <div className="relative min-w-52 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
            <input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="جستجو..."
              aria-label="جستجو"
              className="h-10 w-full rounded-xl border border-border bg-surface-raised ps-9 pe-3 text-sm outline-none transition-smooth focus:border-primary"
            />
          </div>
        )}
        {filters}
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRowClick={readOnly ? onRowOpen : (row) => setEditing(row)}
        actions={readOnly ? undefined : (row) => (
          <div className="flex items-center gap-1">
            {extraActions?.(row, reload)}
            {canDelete && (
              <ConfirmButton
                label="حذف"
                title="حذف مورد"
                message="این مورد حذف می‌شود. آیا مطمئن هستید؟"
                onConfirm={async () => {
                  const result = await adminAction("DELETE", `${endpoint}${String(row.id ?? row.slug)}/`);
                  if (result.ok) reload();
                }}
              />
            )}
          </div>
        )}
      />
      <Pager page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
      <Modal open={editing !== null} onClose={close} title={editing === "new" ? `افزودن — ${title}` : `ویرایش — ${title}`} wide={wide}>
        {editing !== null && <ResourceForm fields={fields} endpoint={endpoint} row={editing === "new" ? null : editing} onSaved={saved} />}
      </Modal>
    </div>
  );
}
