"use client";

import { ChevronLeft, Inbox } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { useElementWidth } from "@/lib/use-element-width";
import { useMediaQuery } from "@/lib/use-media-query";
import type { Row } from "@/features/admin/lib/api";

export interface Column {
  key: string;
  label: string;
  render?: (row: Row) => ReactNode;
  className?: string;
  /** Title of the mobile card; defaults to the first column. */
  primary?: boolean;
  /** Omit from the mobile card. */
  hideOnMobile?: boolean;
  /** Table width such as `26%`, for a column that needs more than an equal share. */
  width?: string;
}

interface DataTableProps {
  columns: Column[];
  rows: Row[];
  loading?: boolean;
  empty?: string;
  rowKey?: string;
  onRowClick?: (row: Row) => void;
  actions?: (row: Row) => ReactNode;
  /** Width of the actions column in the table, for lists with several row actions. */
  actionsWidth?: number;
  /** Rows that are out of use (e.g. inactive products) get a grey background, in the table and on the cards. */
  isMuted?: (row: Row) => boolean;
}

const SKELETON_ROWS = 6;
/** Narrowest a column may get before the list switches to cards, so a table never needs horizontal scrolling. */
const MIN_COLUMN_WIDTH = 128;
const TRAILING_WIDTH = 72;
const MUTED = "bg-fg-muted/15";

const cellText = (value: unknown): ReactNode => {
  if (value === null || value === undefined || value === "") return <span className="text-fg-muted">—</span>;
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  return String(value);
};

const keyOf = (row: Row, rowKey: string, index: number) => String(row[rowKey] ?? index);

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-14 text-center text-fg-muted">
      <span className="grid size-14 place-items-center rounded-full bg-surface-sunken"><Inbox className="size-6" /></span>
      <p className="text-sm">{message}</p>
    </div>
  );
}

/** Keyboard + pointer activation props for a clickable row/card. */
function clickable(onRowClick: ((row: Row) => void) | undefined, row: Row) {
  if (!onRowClick) return {};
  return {
    tabIndex: 0,
    onClick: () => onRowClick(row),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        onRowClick(row);
      }
    },
  };
}

function TableView({ columns, rows, rowKey, onRowClick, actions, actionsWidth, isMuted }: Required<Pick<DataTableProps, "rowKey">> & Omit<DataTableProps, "loading" | "empty" | "rowKey">) {
  const trailing = Boolean(actions) || Boolean(onRowClick);
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr className="border-b border-border bg-surface-sunken/70 text-xs text-fg-muted">
          {columns.map((column) => <th key={column.key} scope="col" style={{ width: column.width }} className="px-4 py-3 text-start font-bold">{column.label}</th>)}
          {trailing && <th scope="col" style={{ width: actionsWidth }} className="px-2"><span className="sr-only">عملیات</span></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={keyOf(row, rowKey, index)}
            {...clickable(onRowClick, row)}
            className={cn("group transition-colors border-b border-border/60 last:border-b-0 hover:bg-primary-soft/40", isMuted?.(row) && MUTED, onRowClick && "cursor-pointer outline-none focus-visible:bg-primary-soft/60")}
          >
            {columns.map((column, i) => (
              <td key={column.key} className={cn("break-words px-4 py-3.5 align-middle", i === 0 && "font-medium", column.className)}>{column.render ? column.render(row) : cellText(row[column.key])}</td>
            ))}
            {trailing && (
              <td className="px-2 py-2 text-end" onClick={(event) => event.stopPropagation()}>
                <div data-actions className="flex items-center justify-end gap-1">
                  {actions?.(row)}
                  {onRowClick && <ChevronLeft aria-hidden className="size-4 text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />}
                </div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CardView({ columns, rows, rowKey, onRowClick, actions, isMuted }: Required<Pick<DataTableProps, "rowKey">> & Omit<DataTableProps, "loading" | "empty" | "rowKey">) {
  const title = columns.find((column) => column.primary) ?? columns[0];
  const details = columns.filter((column) => column !== title && !column.hideOnMobile);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row, index) => (
        <li
          key={keyOf(row, rowKey, index)}
          {...clickable(onRowClick, row)}
          className={cn("rounded-2xl border border-border p-4 shadow-card", isMuted?.(row) ? MUTED : "bg-surface-raised", onRowClick && "transition-smooth cursor-pointer outline-none active:scale-[0.99] focus-visible:border-primary")}
        >
          {title && (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 break-words font-bold">{title.render ? title.render(row) : cellText(row[title.key])}</div>
              {onRowClick && <ChevronLeft aria-hidden className="mt-0.5 size-4 shrink-0 text-fg-muted" />}
            </div>
          )}
          {details.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {details.map((column) => (
                <div key={column.key} className="min-w-0">
                  <dt className="text-xs text-fg-muted">{column.label}</dt>
                  <dd className={cn("mt-0.5 break-words", column.className)}>{column.render ? column.render(row) : cellText(row[column.key])}</dd>
                </div>
              ))}
            </dl>
          )}
          {actions && (
            <div data-actions className="mt-3 flex items-center justify-end gap-1 border-t border-border pt-2" onClick={(event) => event.stopPropagation()}>{actions(row)}</div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Admin data list: a table when the container fits every column, stacked cards otherwise (never scrolls sideways); skeleton rows while loading and a friendly empty state. */
export function DataTable({ columns, rows, loading, empty = "موردی یافت نشد.", rowKey = "id", onRowClick, actions, actionsWidth = TRAILING_WIDTH, isMuted }: DataTableProps) {
  const wide = useMediaQuery("(min-width: 768px)");
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const needed = columns.length * MIN_COLUMN_WIDTH + (actions || onRowClick ? actionsWidth : 0);
  const asTable = wide && (width === 0 || width >= needed);
  const view = { columns, rows, rowKey, onRowClick, actions, actionsWidth, isMuted };
  let body: ReactNode;
  if (loading && rows.length === 0) {
    body = (
      <div role="status" aria-label="در حال بارگذاری" className={cn(asTable && "rounded-card border border-border bg-surface-raised p-3 shadow-card", "flex flex-col gap-2")}>
        {Array.from({ length: SKELETON_ROWS }, (_, i) => <Skeleton key={i} className={asTable ? "h-12 w-full" : "h-28 w-full rounded-2xl"} />)}
      </div>
    );
  } else if (rows.length === 0) {
    body = <div className="rounded-card border border-border bg-surface-raised shadow-card"><EmptyState message={empty} /></div>;
  } else {
    body = (
      <div className={cn("transition-opacity", loading && "opacity-60")}>
        {asTable ? <div className="overflow-hidden rounded-card border border-border bg-surface-raised shadow-card"><TableView {...view} /></div> : <CardView {...view} />}
      </div>
    );
  }
  return <div ref={containerRef} className="min-w-0">{body}</div>;
}
