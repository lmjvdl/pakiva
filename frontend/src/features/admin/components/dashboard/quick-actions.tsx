import { FilePlus2, PackagePlus, Store } from "lucide-react";
import Link from "next/link";

import type { Can } from "@/features/admin/lib/permissions";

const ACTIONS = [
  { href: "/admin/inventory/counter", label: "فروش حضوری", icon: Store, permission: "inventory.counter.sell" },
  { href: "/admin/products/new", label: "محصول جدید", icon: PackagePlus, permission: "catalog.product.manage" },
  { href: "/admin/articles/new", label: "مقاله‌ی جدید", icon: FilePlus2, permission: "articles.article.manage" },
] as const;

/** The things staff start most often, one tap from the dashboard. */
export function QuickActions({ can }: { can: Can }) {
  return ACTIONS.filter(({ permission }) => can(permission)).map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} className="transition-smooth inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface-raised px-4 text-sm font-medium hover:border-primary active:scale-[0.97]">
      <Icon aria-hidden className="size-4 text-primary-ink" />{label}
    </Link>
  ));
}
