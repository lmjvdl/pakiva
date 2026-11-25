import Link from "next/link";

import { buildHref } from "@/features/catalog/lib/listing-params";
import { cn } from "@/lib/cn";
import { sortOptions, strings } from "@/lib/strings";

interface SortTabsProps {
  basePath: string;
  params: Record<string, string>;
}

/** Crawlable sort links. */
export function SortTabs({ basePath, params }: SortTabsProps) {
  const active = params.ordering ?? sortOptions[0].value;
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label={strings.sortLabel}>
      {sortOptions.map((option) => (
        <Link
          key={option.value}
          href={buildHref(basePath, params, { ordering: option.value, page: null })}
          role="tab"
          aria-selected={active === option.value}
          rel="nofollow"
          className={cn(
            "transition-smooth shrink-0 rounded-full px-4 py-1.5 text-sm",
            active === option.value ? "bg-primary text-primary-fg" : "bg-surface-sunken text-fg-muted hover:text-fg",
          )}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
