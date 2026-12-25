import { ChevronLeft, CircleCheck } from "lucide-react";
import Link from "next/link";

import type { Row } from "@/features/admin/lib/api";
import { num } from "@/features/admin/lib/row";
import type { WorkItem } from "@/features/admin/lib/work-items";
import { formatNumber } from "@/lib/format";

/** The day's to-do list: what is waiting comes first with its count, sections with nothing waiting fold into one line. */
export function TaskList({ items, live }: { items: WorkItem[]; live: Row }) {
  const waiting = items.filter(({ key }) => num(live, key) > 0);
  const clear = items.filter(({ key }) => num(live, key) === 0);
  return (
    <section aria-labelledby="today-tasks" className="rounded-card border border-border bg-surface-raised">
      <h2 id="today-tasks" className="border-b border-border px-4 py-3 text-base font-black">کارهای مانده</h2>
      {waiting.length === 0 && (
        <p className="flex items-center gap-2 px-4 py-6 text-sm"><CircleCheck aria-hidden className="size-5 text-success" />کاری در انتظار شما نیست.</p>
      )}
      <ul className="divide-y divide-border">
        {waiting.map(({ key, label, href, icon: Icon }) => (
          <li key={key}>
            <Link href={href} className="transition-smooth group flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-primary-soft">
              <b className="min-w-9 rounded-lg bg-primary px-2 py-1 text-center text-base leading-6 text-primary-fg">{formatNumber(num(live, key))}</b>
              <span className="min-w-0 flex-1 text-sm font-medium">{label}</span>
              <Icon aria-hidden className="size-4 shrink-0 text-fg-muted" />
              <ChevronLeft aria-hidden className="transition-smooth size-4 shrink-0 text-fg-muted group-hover:-translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
      {clear.length > 0 && (
        <details className="border-t border-border px-4 py-3 text-sm">
          <summary className="cursor-pointer text-fg-muted">{formatNumber(clear.length)} بخش بدون کار مانده</summary>
          <ul className="mt-2 flex flex-wrap gap-2">
            {clear.map(({ key, short, href }) => <li key={key}><Link href={href} className="block rounded-full bg-surface-sunken px-3 py-1.5 text-xs hover:text-primary-ink">{short}</Link></li>)}
          </ul>
        </details>
      )}
    </section>
  );
}
