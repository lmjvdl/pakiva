"use client";

import { Printer, Undo2 } from "lucide-react";

import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { Row } from "@/features/admin/lib/api";
import { bool, num, str } from "@/features/admin/lib/row";

interface RecentSalesProps {
  sales: Row[];
  onUndo: (sale: Row) => void;
}

/** The latest in-store sales; any of them can be undone while it is still active. */
export function RecentSales({ sales, onUndo }: RecentSalesProps) {
  if (sales.length === 0) return null;
  return (
    <section className="mt-8 xl:mt-0">
      <h2 className="mb-2 text-sm font-bold">آخرین فروش‌های حضوری</h2>
      <ul className="grid grid-cols-1 gap-2">
        {sales.map((sale) => {
          const voided = bool(sale, "is_voided");
          return (
            <li key={str(sale, "id")} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-raised p-3 text-sm">
              <span className="min-w-0 flex-1 basis-40">
                <span className={voided ? "text-fg-muted line-through" : "font-medium"}>{str(sale, "title")}{str(sale, "variant_label") && ` — ${str(sale, "variant_label")}`}</span>
                <span className="block text-xs text-fg-muted">{formatDateTime(str(sale, "sold_at"))} · {str(sale, "actor_name")}</span>
              </span>
              <span className="text-xs">{formatNumber(num(sale, "quantity"))} عدد · {formatToman(num(sale, "total"))}</span>
              {!voided && <a href={`/admin/print/sale/${str(sale, "id")}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs hover:bg-surface-sunken"><Printer className="size-4" aria-hidden />فاکتور</a>}
              {voided ? (
                <ToneBadge tone="neutral">برگردانده شد</ToneBadge>
              ) : (
                <button type="button" onClick={() => onUndo(sale)} className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs hover:bg-surface-sunken"><Undo2 className="size-4" />برگردان</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
