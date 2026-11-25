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
  if (pages <= 1) return <p className="mt-2 text-xs text-fg-muted">{formatNumber(count)} مورد</p>;
  const button = "flex size-9 items-center justify-center rounded-xl border border-border bg-surface-raised disabled:opacity-40";
  return (
    <div className="mt-3 flex items-center justify-between text-sm">
      <span className="text-xs text-fg-muted">{formatNumber(count)} مورد</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="قبلی" disabled={page <= 1} onClick={() => onChange(page - 1)} className={button}><ChevronRight className="size-4" /></button>
        <span>{formatNumber(page)} / {formatNumber(pages)}</span>
        <button type="button" aria-label="بعدی" disabled={page >= pages} onClick={() => onChange(page + 1)} className={button}><ChevronLeft className="size-4" /></button>
      </div>
    </div>
  );
}
