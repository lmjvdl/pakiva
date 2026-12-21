import type { ReactNode } from "react";

import { formatNumber } from "@/lib/format";
import { usePaper } from "@/features/documents/components/paper-context";

export interface Column<Row> {
  header: string;
  cell: (row: Row, index: number) => ReactNode;
  /** The line's headline in stacked mode (the row number is added in front). One column per table. */
  primary?: boolean;
  /** Short numeric content: keeps its natural width instead of competing with the text column. */
  compact?: boolean;
  /** Cell left empty on purpose to be filled by hand; shows as a ruled blank in stacked mode. */
  blank?: boolean;
  bold?: boolean;
  /** Only meaningful as a table column (e.g. the running row number). */
  tableOnly?: boolean;
}

interface DataTableProps<Row> {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row, index: number) => string;
  /** Totals row: a `<tr>` for the table, any block for the stacked cards. */
  footer?: (stacked: boolean) => ReactNode;
  headerClassName?: string;
}

const cell = "border border-fg px-2 py-1 align-middle [overflow-wrap:anywhere]";

/** A table that turns into bordered cards on narrow paper so nothing is squeezed or cut off. */
export function DataTable<Row>({ columns, rows, rowKey, footer, headerClassName = "bg-fg text-surface" }: DataTableProps<Row>) {
  const { stacked } = usePaper();
  if (stacked) return <StackedRows columns={columns} rows={rows} rowKey={rowKey} footer={footer} />;
  return (
    <table className="w-full border-collapse border-2 border-fg text-sm">
      <thead>
        <tr className={headerClassName}>
          {columns.map((column) => <th key={column.header} className={`${cell} text-center ${column.compact ? "w-px whitespace-nowrap" : ""}`}>{column.header}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={rowKey(row, index)} className={`break-inside-avoid ${index % 2 === 1 ? "bg-surface-sunken" : ""}`}>
            {columns.map((column) => (
              <td key={column.header} className={`${cell} ${column.primary ? "text-start font-bold" : "text-center"} ${column.bold ? "font-bold" : ""} ${column.compact ? "w-px whitespace-nowrap" : ""} ${column.blank ? "h-9 min-w-24" : ""}`}>
                {column.blank ? null : column.cell(row, index)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {footer && <tfoot>{footer(false)}</tfoot>}
    </table>
  );
}

function StackedRows<Row>({ columns, rows, rowKey, footer }: Omit<DataTableProps<Row>, "headerClassName">) {
  const primary = columns.find((column) => column.primary) ?? columns[0];
  if (!primary) return null;
  const details = columns.filter((column) => column !== primary && !column.tableOnly);
  return (
    <div className="border-2 border-fg text-sm">
      <ul>
        {rows.map((row, index) => (
          <li key={rowKey(row, index)} className={`break-inside-avoid border-b border-fg ${index % 2 === 1 ? "bg-surface-sunken" : ""}`}>
            <p className="flex gap-2 border-b border-border px-2 py-1 font-bold [overflow-wrap:anywhere]"><span>{formatNumber(index + 1)}.</span><span className="min-w-0 flex-1">{primary.cell(row, index)}</span></p>
            <dl className="px-2 py-1">
              {details.map((column) => (
                <div key={column.header} className="flex items-end justify-between gap-2 py-px">
                  <dt className="shrink-0 text-fg-muted">{column.header}</dt>
                  {column.blank ? <dd className="h-5 min-w-16 flex-1 border-b border-border" /> : <dd className={`min-w-0 text-end [overflow-wrap:anywhere] ${column.bold ? "font-bold" : ""}`}>{column.cell(row, index)}</dd>}
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {footer?.(true)}
    </div>
  );
}
