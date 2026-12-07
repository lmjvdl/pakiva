import { Clock, MapPin } from "lucide-react";
import type { ReactNode } from "react";

import type { ContactPage } from "@/features/contact/schemas";

function Highlight({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-border bg-surface-raised p-4 sm:p-5">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-fg-muted">{title}</p>
        <div className="font-bold leading-7">{children}</div>
      </div>
    </div>
  );
}

/** At-a-glance facts straight under the hero: working hours and address. */
export function ContactHighlights({ page }: { page: ContactPage }) {
  const items = [
    page.working_hours && <Highlight key="hours" icon={<Clock aria-hidden className="size-7" />} title="ساعات پاسخگویی">{page.working_hours}</Highlight>,
    page.address && <Highlight key="address" icon={<MapPin aria-hidden className="size-7" />} title="نشانی"><span className="line-clamp-2 text-sm">{page.address}</span></Highlight>,
  ].filter(Boolean);
  if (items.length === 0) return null;
  return <div className="grid gap-3 md:grid-flow-col md:auto-cols-fr">{items}</div>;
}
