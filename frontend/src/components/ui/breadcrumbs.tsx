import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { strings } from "@/lib/strings";

export interface Crumb {
  name: string;
  href: string;
}

/** Visual breadcrumb trail (JSON-LD is rendered separately). */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const trail = [{ name: strings.home, href: "/" }, ...items];
  return (
    <nav aria-label="مسیر صفحه" className="flex flex-wrap items-center gap-1 text-xs text-fg-muted">
      {trail.map((item, index) => (
        <span key={item.href} className="flex items-center gap-1">
          {index > 0 && <ChevronLeft className="size-3" />}
          {index === trail.length - 1 ? (
            <span className="text-fg">{item.name}</span>
          ) : (
            <Link href={item.href} className="hover:text-primary">
              {item.name}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
