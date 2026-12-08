import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import { strings } from "@/lib/strings";
import type { CategoryNode } from "@/features/catalog/schemas";

const CHIP_CLASS =
  "transition-smooth flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface-raised ps-1.5 pe-3.5 text-sm active:scale-95 hover:border-primary hover:bg-primary-soft";

/** Single-row pills for subcategories; overflow scrolls horizontally. */
export function SubcategoryChips({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) return null;
  return (
    <nav
      aria-label={strings.subcategories}
      className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {categories.map((child) => (
        <Link key={child.id} href={`/category/${child.slug}`} className={CHIP_CLASS}>
          <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-primary-soft">
            <MediaImage src={child.icon} alt="" sizes="96px" quality={95} className="rounded-full" />
          </span>
          {child.name}
        </Link>
      ))}
    </nav>
  );
}
