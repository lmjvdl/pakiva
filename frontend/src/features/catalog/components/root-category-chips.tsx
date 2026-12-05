import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import { strings } from "@/lib/strings";
import type { CategoryNode } from "@/features/catalog/schemas";

interface RootCategoryChipsProps {
  categories: CategoryNode[];
  activeSlug: string | undefined;
  basePath: string;
}

/** Top-level category filter chips; "All" is the default. */
export function RootCategoryChips({ categories, activeSlug, basePath }: RootCategoryChipsProps) {
  const chip = "transition-smooth flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm";
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      <Link href={basePath} className={cn(chip, !activeSlug ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface-raised")}>
        {strings.all}
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`${basePath}?category=${category.slug}`}
          className={cn(chip, activeSlug === category.slug ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface-raised")}
        >
          <span className="relative size-5 overflow-hidden rounded-full">
            <MediaImage src={category.icon} alt="" sizes="64px" quality={95} />
          </span>
          {category.name}
        </Link>
      ))}
    </div>
  );
}
