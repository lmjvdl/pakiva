import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { currentPageClass, pageCellClass, PageStrip } from "@/components/ui/page-strip";
import { buildHref } from "@/features/catalog/lib/listing-params";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string>;
}

/** Server-rendered, crawlable pagination. */
export function Pagination({ page, totalPages, basePath, params }: PaginationProps) {
  if (totalPages <= 1) return null;
  const href = (target: number) => buildHref(basePath, params, { page: target === 1 ? null : String(target) });
  const arrow = cn(pageCellClass, "max-w-10");
  return (
    <nav aria-label="صفحه‌بندی" className="mt-8 flex items-center justify-center gap-0.5 sm:gap-1">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" aria-label="صفحه قبل" className={arrow}>
          <ChevronRight className="size-5" />
        </Link>
      )}
      <PageStrip
        page={page}
        totalPages={totalPages}
        renderPage={(n) => (
          <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={cn(pageCellClass, n === page && currentPageClass)}>
            {formatNumber(n)}
          </Link>
        )}
      />
      {page < totalPages && (
        <Link href={href(page + 1)} rel="next" aria-label="صفحه بعد" className={arrow}>
          <ChevronLeft className="size-5" />
        </Link>
      )}
    </nav>
  );
}
