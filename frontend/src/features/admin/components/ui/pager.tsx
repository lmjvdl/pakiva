import { ChevronLeft, ChevronRight } from "lucide-react";

import { currentPageClass, pageCellClass, PageStrip } from "@/components/ui/page-strip";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface PagerProps {
  page: number;
  count: number;
  pageSize: number;
  onChange: (page: number) => void;
}

const arrowClass = cn(pageCellClass, "max-w-10 disabled:pointer-events-none disabled:opacity-40");

export function Pager({ page, count, pageSize, onChange }: PagerProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return <p className="mt-3 text-xs text-fg-muted">{formatNumber(count)} مورد</p>;
  return (
    <nav aria-label="صفحه‌بندی" className="mt-4 flex flex-col items-center gap-2 text-sm sm:flex-row sm:justify-between sm:gap-3">
      <span className="text-xs text-fg-muted">{formatNumber(count)} مورد</span>
      <div className="flex w-full min-w-0 items-center justify-center gap-0.5 sm:w-auto sm:gap-1">
        <button type="button" aria-label="قبلی" disabled={page <= 1} onClick={() => onChange(page - 1)} className={arrowClass}><ChevronRight className="size-4 shrink-0" /></button>
        <PageStrip
          page={page}
          totalPages={pages}
          renderPage={(n) => (
            <button type="button" aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)} className={cn(pageCellClass, n === page && currentPageClass)}>
              {formatNumber(n)}
            </button>
          )}
        />
        <button type="button" aria-label="بعدی" disabled={page >= pages} onClick={() => onChange(page + 1)} className={arrowClass}><ChevronLeft className="size-4 shrink-0" /></button>
      </div>
    </nav>
  );
}
