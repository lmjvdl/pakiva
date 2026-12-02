"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { buildAdminCrumbs } from "@/features/admin/lib/breadcrumbs";

/** Breadcrumb trail for every admin page, derived from the route and the navigation config. */
export function AdminBreadcrumbs() {
  const trail = buildAdminCrumbs(usePathname());
  if (trail.length === 0) return null;
  return (
    <nav aria-label="مسیر صفحه" className="-mx-1 mb-4 overflow-x-auto px-1 pb-1">
      <ol className="flex w-max min-w-full items-center gap-1 text-xs text-fg-muted">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
              {index > 0 && <ChevronLeft aria-hidden className="size-3 shrink-0" />}
              {crumb.href && !last ? (
                <Link href={crumb.href} className="transition-smooth whitespace-nowrap hover:text-primary-ink">{crumb.label}</Link>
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
