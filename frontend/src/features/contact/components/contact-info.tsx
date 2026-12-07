import { MapPin, Navigation } from "lucide-react";

import { toPersianDigits } from "@/lib/format";
import type { ContactPage } from "@/features/contact/schemas";

/** Full-width location band: address, postal code and the map link. */
export function ContactInfo({ page }: { page: ContactPage }) {
  if (!page.address) return null;
  return (
    <section aria-labelledby="contact-location" className="relative overflow-hidden rounded-card border border-border bg-surface-raised p-6 sm:p-8">
      <MapPin aria-hidden className="pointer-events-none absolute -bottom-6 -start-4 size-44 text-primary opacity-10" strokeWidth={1} />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="contact-location" className="text-lg font-black">دفتر ما</h2>
          <address className="max-w-2xl text-sm not-italic leading-8 text-fg-muted">{page.address}</address>
          {page.postal_code && <p className="text-sm text-fg-muted">کد پستی: {toPersianDigits(page.postal_code)}</p>}
        </div>
        {page.map_url && (
          <a
            href={page.map_url} target="_blank" rel="noopener noreferrer"
            className="transition-smooth flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-fg shadow-card hover:bg-primary-strong"
          >
            <Navigation className="size-4" aria-hidden />
            مسیریابی روی نقشه
          </a>
        )}
      </div>
    </section>
  );
}
