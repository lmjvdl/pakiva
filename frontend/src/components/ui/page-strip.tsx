import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { compactPageItems, pageItems, type PageItem } from "@/lib/pagination";

interface PageStripProps {
  page: number;
  totalPages: number;
  /** Renders one page number as a link or a button. */
  renderPage: (page: number) => ReactNode;
}

/** Cells shrink together on narrow phones instead of overflowing. */
export const pageCellClass =
  "transition-smooth flex h-11 w-full min-w-0 items-center justify-center rounded-xl text-sm tabular-nums hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-primary sm:h-10";
export const currentPageClass = "bg-primary font-bold text-primary-fg hover:bg-primary";

function Strip({ items, renderPage, className }: { items: readonly PageItem[]; renderPage: PageStripProps["renderPage"]; className: string }) {
  return (
    <ol className={cn("min-w-0 items-center gap-0.5 sm:gap-1", className)}>
      {items.map((item, index) => (
        <li key={item === "gap" ? `gap-${index}` : item} className="w-10 min-w-0 shrink">
          {item === "gap" ? <span aria-hidden className="flex h-11 select-none items-center justify-center text-fg-muted sm:h-10">…</span> : renderPage(item)}
        </li>
      ))}
    </ol>
  );
}

/** Page numbers with the last page always in sight; phones get a shorter strip. */
export function PageStrip({ page, totalPages, renderPage }: PageStripProps) {
  return (
    <>
      <Strip items={compactPageItems(page, totalPages)} renderPage={renderPage} className="flex sm:hidden" />
      <Strip items={pageItems(page, totalPages)} renderPage={renderPage} className="hidden sm:flex" />
    </>
  );
}
