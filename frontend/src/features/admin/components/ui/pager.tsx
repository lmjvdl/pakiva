import { ChevronLeft, ChevronRight } from "lucide-react";

import { formatNumber } from "@/lib/format";

interface PagerProps {
  page: number;
  count: number;
  pageSize: number;
  onChange: (page: number) => void;
}

export function Pager({ page, count, pageSize, onChange }: PagerProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return <p className="mt-3 text-xs text-fg-muted">{formatNumber(count)} مورد</p>;
  const button = "transition-smooth flex size-11 items-center justify-center rounded-xl border border-border bg-surface-raised hover:bg-surface-sunken disabled:pointer-events-none disabled:opacity-40 sm:size-10";
  return (
    <nav aria-label="صفحه‌بندی" className="mt-4 flex items-center justify-between gap-3 text-sm">
      <span className="text-xs text-fg-muted">{formatNumber(count)} مورد</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="قبلی" disabled={page <= 1} onClick={() => onChange(page - 1)} className={button}><ChevronRight className="size-4" /></button>
        <span className="min-w-16 text-center tabular-nums">{formatNumber(page)} / {formatNumber(pages)}</span>
        <button type="button" aria-label="بعدی" disabled={page >= pages} onClick={() => onChange(page + 1)} className={button}><ChevronLeft className="size-4" /></button>
      </div>
    </nav>
  );
}
