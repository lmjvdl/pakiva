import { ExternalLink } from "lucide-react";

import { bool, str } from "@/features/admin/lib/row";
import type { Row } from "@/features/admin/lib/api";

export const productSiteHref = (row: Row): string => `/product/${encodeURIComponent(str(row, "slug"))}`;

/** Row action: opens the product's public page in a new tab; an inactive product has no public page. */
export function ViewOnSiteLink({ row }: { row: Row }) {
  const shape = "grid size-11 place-items-center rounded-xl";
  if (!bool(row, "is_active")) {
    return <span title="این محصول غیرفعال است و در سایت نمایش داده نمی‌شود." className={`${shape} text-fg-muted opacity-40`}><ExternalLink aria-hidden className="size-4" /></span>;
  }
  return (
    <a href={productSiteHref(row)} target="_blank" rel="noopener noreferrer" title="مشاهده در سایت" aria-label={`مشاهده ${str(row, "title")} در سایت`} className={`${shape} transition-smooth text-primary-ink hover:bg-primary-soft`}>
      <ExternalLink aria-hidden className="size-4" />
    </a>
  );
}
