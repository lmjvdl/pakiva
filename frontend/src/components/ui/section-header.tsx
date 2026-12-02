import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { strings } from "@/lib/strings";

interface SectionHeaderProps {
  title: string;
  icon?: ReactNode;
  href?: string;
}

/** Section title with a brand accent bar and an optional "show all" pill link. */
export function SectionHeader({ title, icon, href }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-lg font-black sm:text-xl">
        <span aria-hidden className="h-6 w-1.5 rounded-full bg-primary" />
        {icon}
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className="transition-smooth group flex min-h-9 items-center gap-1 rounded-full bg-primary-soft px-3.5 text-sm font-bold text-primary-ink hover:bg-primary hover:text-primary-fg"
        >
          {strings.showAll}
          <ChevronLeft className="transition-smooth size-4 group-hover:-translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
