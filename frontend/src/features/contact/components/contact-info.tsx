import { Clock, MapPin, Navigation } from "lucide-react";
import type { ReactNode } from "react";

import { toPersianDigits } from "@/lib/format";
import type { ContactPage } from "@/features/contact/schemas";

function InfoRow({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-ink">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-fg-muted">{title}</dt>
        <dd className="text-sm leading-7">{children}</dd>
      </div>
    </div>
  );
}

/** Address, postal code, working hours and the map link of the shop. */
export function ContactInfo({ page }: { page: ContactPage }) {
  if (!page.address && !page.working_hours) return null;
  return (
    <section aria-label="نشانی و ساعات کاری" className="flex flex-col gap-4 rounded-card border border-border bg-surface-raised p-4 sm:p-5">
      <h2 className="text-lg font-black">دفتر و ساعات پاسخگویی</h2>
      <dl className="flex flex-col gap-4">
        {page.address && (
          <InfoRow icon={<MapPin className="size-5" aria-hidden />} title="نشانی">
            <address className="not-italic">{page.address}</address>
            {page.postal_code && <span className="block text-fg-muted">کد پستی: {toPersianDigits(page.postal_code)}</span>}
          </InfoRow>
        )}
        {page.working_hours && <InfoRow icon={<Clock className="size-5" aria-hidden />} title="ساعات پاسخگویی">{page.working_hours}</InfoRow>}
      </dl>
      {page.map_url && (
        <a
          href={page.map_url} target="_blank" rel="noopener noreferrer"
          className="transition-smooth flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-fg hover:bg-primary-strong"
        >
          <Navigation className="size-4" aria-hidden />
          مسیریابی روی نقشه
        </a>
      )}
    </section>
  );
}
