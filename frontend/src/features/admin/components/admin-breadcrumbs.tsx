"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname } from "next/navigation";

import { ListLink } from "@/features/admin/components/ui/list-link";
import { buildAdminCrumbs } from "@/features/admin/lib/breadcrumbs";

/** Breadcrumb trail for every admin page, derived from the route and the navigation config. */
export function AdminBreadcrumbs() {
  const trail = buildAdminCrumbs(usePathname());
  if (trail.length === 0) return null;
  return (
    <nav aria-label="مسیر صفحه" className="mb-4">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-fg-muted">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
              {index > 0 && <ChevronLeft aria-hidden className="size-3 shrink-0" />}
              {crumb.href && !last ? (
                <ListLink href={crumb.href} className="transition-smooth hover:text-primary-ink">{crumb.label}</ListLink>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "font-medium text-fg" : undefined}>{crumb.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
