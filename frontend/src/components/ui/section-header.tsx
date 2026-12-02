import Link from "next/link";
import type { ReactNode } from "react";

import { strings } from "@/lib/strings";

interface SectionHeaderProps {
  title: string;
  icon?: ReactNode;
  href?: string;
}

/** Section title with an optional "show all" link. */
export function SectionHeader({ title, icon, href }: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        {icon}
        {title}
      </h2>
      {href && (
        <Link href={href} className="transition-smooth text-sm font-medium text-primary-ink hover:opacity-70">
          {strings.showAll}
        </Link>
      )}
    </div>
  );
}
