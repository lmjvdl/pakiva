import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import type { Row } from "@/features/admin/lib/api";

export interface Column {
  key: string;
  label: string;
  render?: (row: Row) => ReactNode;
  className?: string;
}

interface DataTableProps {
  columns: Column[];
  rows: Row[];
  loading?: boolean;
  empty?: string;
  rowKey?: string;
  onRowClick?: (row: Row) => void;
  actions?: (row: Row) => ReactNode;
}

const cellText = (value: unknown): ReactNode => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  return String(value);
};

/** Responsive data table; scrolls horizontally on small screens. */
export function DataTable({ columns, rows, loading, empty = "موردی یافت نشد.", rowKey = "id", onRowClick, actions }: DataTableProps) {
  if (loading && rows.length === 0) return <Skeleton className="h-48 w-full" />;
  return (
    <div className={cn("overflow-x-auto rounded-card border border-border bg-surface-raised transition-opacity", loading && "opacity-60")}>
      <table className="w-full min-w-max text-sm">
        <thead className="bg-surface-sunken text-xs text-fg-muted">
          <tr>
            {columns.map((column) => <th key={column.key} className="px-3 py-2.5 text-start font-medium">{column.label}</th>)}
            {actions && <th className="w-px px-3" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 && (
            <tr><td colSpan={columns.length + 1} className="p-8 text-center text-fg-muted">{empty}</td></tr>
          )}
          {rows.map((row, index) => (
            <tr
              key={String(row[rowKey] ?? index)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn("transition-colors", onRowClick && "cursor-pointer hover:bg-surface-sunken")}
            >
              {columns.map((column) => (
                <td key={column.key} className={cn("px-3 py-2.5", column.className)}>{column.render ? column.render(row) : cellText(row[column.key])}</td>
              ))}
              {actions && <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
