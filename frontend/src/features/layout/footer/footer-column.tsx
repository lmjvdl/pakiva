"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { cn } from "@/lib/cn";
import type { FooterColumnData } from "@/features/layout/footer/footer-data";

/** Link column: an accordion on mobile, always open from the md breakpoint up. The links stay in the HTML either way. */
export function FooterColumn({ column }: { column: FooterColumnData }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="border-b border-border md:border-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between py-3.5 text-sm font-bold md:pointer-events-none md:py-0 md:pb-4 md:text-base"
        >
          {column.title}
          <ChevronDown className={cn("transition-smooth size-4 text-fg-muted md:hidden", open && "rotate-180")} />
        </button>
      </h3>
      <div
        id={panelId}
        className={cn("transition-smooth grid md:grid-rows-[1fr] md:opacity-100", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <ul className="flex min-h-0 flex-col gap-2.5 overflow-hidden pb-3 text-sm md:pb-0">
          {column.links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="transition-smooth inline-block py-0.5 text-fg-muted hover:translate-x-[-2px] hover:text-primary">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
