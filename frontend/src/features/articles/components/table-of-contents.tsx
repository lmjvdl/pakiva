import { cn } from "@/lib/cn";
import type { Heading } from "@/features/articles/lib/tree";

/** In-page navigation built from h2/h3 headings. */
export function TableOfContents({ headings }: { headings: Heading[] }) {
  const items = headings.filter((h) => h.level <= 3);
  if (items.length < 3) return null;
  return (
    <nav aria-label="فهرست مطالب" className="rounded-card border border-border bg-surface-raised p-4">
      <h2 className="mb-2 text-sm font-bold">فهرست مطالب</h2>
      <ul className="flex flex-col gap-1 text-sm">
        {items.map((heading) => (
          <li key={heading.id} className={cn(heading.level === 3 && "ms-4")}>
            <a href={`#${heading.id}`} className="text-fg-muted transition-colors hover:text-primary-ink">{heading.text}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
