import Link from "next/link";

import { MediaImage } from "@/components/ui/media-image";
import type { FooterColumnData } from "@/features/layout/footer/footer-data";

/** One subject of the footer on one line: its name, then its links. Phones swipe the line; wider screens wrap it. */
export function FooterRow({ row }: { row: FooterColumnData }) {
  return (
    <div className="flex items-center gap-4 border-b border-border last:border-b-0 lg:items-baseline">
      <h3 className="w-16 shrink-0 text-xs font-black text-primary-ink lg:w-24">{row.title}</h3>
      <ul className="flex min-w-0 flex-1 items-center gap-x-5 overflow-x-auto text-xs [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
        {row.links.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link href={link.href} className="transition-smooth group flex min-h-11 items-center gap-2 whitespace-nowrap text-fg-muted hover:text-primary-ink lg:min-h-9">
              {link.image !== undefined && <span className="relative size-8 shrink-0 overflow-hidden rounded-full border border-border bg-on-scrim"><MediaImage src={link.image} alt="" sizes="32px" fit="contain" /></span>}
              <span className={link.image === undefined ? undefined : "max-w-44 truncate"}>{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
