import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { JsonLd } from "@/components/ui/json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";
import { strings } from "@/lib/strings";

export interface Crumb {
  name: string;
  href: string;
}

interface BreadcrumbsProps {
  items: Crumb[];
  /** Also emit schema.org BreadcrumbList JSON-LD (use on indexable pages). */
  structuredData?: boolean;
}

/** Breadcrumb trail starting at Home; the last item is the current page. Scrolls sideways on narrow screens. */
export function Breadcrumbs({ items, structuredData }: BreadcrumbsProps) {
  const trail = [{ name: strings.home, href: "/" }, ...items];
  return (
    <nav aria-label="مسیر صفحه" className="-mx-1 overflow-x-auto px-1 pb-1">
      {structuredData && <JsonLd data={breadcrumbJsonLd(trail.map((item) => ({ name: item.name, path: item.href })))} />}
      <ol className="flex w-max min-w-full items-center gap-1 text-xs text-fg-muted">
        {trail.map((item, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-1">
              {index > 0 && <ChevronLeft aria-hidden className="size-3 shrink-0" />}
              {last ? (
                <span aria-current="page" className="max-w-[16rem] truncate font-medium text-fg">{item.name}</span>
              ) : (
                <Link href={item.href} className="transition-smooth whitespace-nowrap hover:text-primary-ink">{item.name}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
