"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { CategoryNode } from "@/features/catalog/schemas";

const COLLAPSED_COUNT = 8;

/** Compact wrapping pills for subcategories; long lists collapse behind a toggle. */
export function SubcategoryChips({ categories }: { categories: CategoryNode[] }) {
  const [expanded, setExpanded] = useState(false);
  if (categories.length === 0) return null;
  const collapsible = categories.length > COLLAPSED_COUNT;
  const visible = collapsible && !expanded ? categories.slice(0, COLLAPSED_COUNT) : categories;
  const chip =
    "transition-smooth flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface-raised ps-1.5 pe-3.5 text-sm active:scale-95 hover:border-primary hover:bg-primary-soft";
  return (
    <nav aria-label={strings.subcategories} className="flex flex-wrap gap-2">
      {visible.map((child) => (
        <Link key={child.id} href={`/category/${child.slug}`} className={chip}>
          <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-primary-soft">
            <MediaImage src={child.icon} alt="" sizes="96px" quality={95} className="rounded-full" />
          </span>
          {child.name}
        </Link>
      ))}
      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className={cn(chip, "px-3.5 font-medium text-primary-ink")}
        >
          {expanded ? strings.showLess : `${strings.showAll} (${formatNumber(categories.length)})`}
          <ChevronDown className={cn("transition-smooth size-4", expanded && "rotate-180")} />
        </button>
      )}
    </nav>
  );
}
