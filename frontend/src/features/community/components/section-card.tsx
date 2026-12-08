import type { ReactNode } from "react";

interface SectionCardProps {
  id: string;
  title: string;
  /** Short note next to the title, e.g. the item count. */
  meta?: string;
  children: ReactNode;
}

/** Anchored storefront section (product page tabs jump here). */
export function SectionCard({ id, title, meta, children }: SectionCardProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32">
      <h2 id={`${id}-title`} className="mb-4 flex items-center gap-2.5 text-lg font-black">
        <span aria-hidden className="h-6 w-1.5 rounded-full bg-primary" />
        {title}
        {meta && <span className="text-sm font-normal text-fg-muted">{meta}</span>}
      </h2>
      {children}
    </section>
  );
}
