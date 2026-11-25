import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { buildHref } from "@/features/catalog/lib/listing-params";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string>;
}

function pageWindow(page: number, total: number): number[] {
  const start = Math.max(1, Math.min(page - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Server-rendered, crawlable pagination. */
export function Pagination({ page, totalPages, basePath, params }: PaginationProps) {
  if (totalPages <= 1) return null;
  const href = (target: number) => buildHref(basePath, params, { page: target === 1 ? null : String(target) });
  const item = "transition-smooth flex size-10 items-center justify-center rounded-xl text-sm hover:bg-surface-sunken";
  return (
    <nav aria-label="صفحه‌بندی" className="mt-8 flex items-center justify-center gap-1">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" aria-label="صفحه قبل" className={item}>
          <ChevronRight className="size-5" />
        </Link>
      )}
      {pageWindow(page, totalPages).map((n) => (
        <Link
          key={n}
          href={href(n)}
          aria-current={n === page ? "page" : undefined}
          className={cn(item, n === page && "bg-primary text-primary-fg hover:bg-primary")}
        >
          {formatNumber(n)}
        </Link>
      ))}
      {page < totalPages && (
        <Link href={href(page + 1)} rel="next" aria-label="صفحه بعد" className={item}>
          <ChevronLeft className="size-5" />
        </Link>
      )}
    </nav>
  );
}
