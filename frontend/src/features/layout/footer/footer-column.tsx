"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/cn";
import type { FooterColumnData } from "@/features/layout/footer/footer-data";

/** Link column: an accordion on mobile, always open from the md breakpoint up. The links stay in the HTML either way. */
export function FooterColumn({ column }: { column: FooterColumnData }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="border-b border-border md:border-0">
      <h3 className="relative md:after:mt-2 md:after:block md:after:h-0.5 md:after:w-6 md:after:rounded-full md:after:bg-primary">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between py-4 text-sm font-bold md:pointer-events-none md:py-0 md:pb-2 md:text-base"
        >
          {column.title}
          <ChevronDown className={cn("transition-smooth size-4 text-fg-muted md:hidden", open && "rotate-180")} />
        </button>
      </h3>
      <div
        id={panelId}
        className={cn("transition-smooth grid md:grid-rows-[1fr] md:opacity-100", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <ul className="flex min-h-0 flex-col gap-2.5 overflow-hidden pb-3 text-sm md:gap-1 md:pt-3 md:pb-0">
          {column.links.map((link) => (
            <li key={link.href}>
              {link.caption === undefined ? (
                <Link href={link.href} className="transition-smooth inline-block py-0.5 text-fg-muted hover:translate-x-[-2px] hover:text-primary-ink">
                  {link.label}
                </Link>
              ) : (
                <Link href={link.href} className="transition-smooth group flex items-center gap-3 py-0.5">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border">
                    <MediaImage src={link.image} alt="" sizes="48px" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="line-clamp-2 text-fg-muted group-hover:text-primary-ink">{link.label}</span>
                    <span className="text-xs font-medium text-fg">{link.caption}</span>
                  </span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
