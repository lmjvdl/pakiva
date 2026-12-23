import { CircleCheck, PhoneCall } from "lucide-react";

import { telHref } from "@/features/layout/footer/footer-data";
import { publicEnv } from "@/lib/env/public";
import { toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";

/** 09135132136 → 0913 513 2136, the way people read a mobile number aloud. */
const readable = (phone: string): string => toPersianDigits(phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"));

const TEXTS = {
  /** Before the order: calling first and paying first are both fine. */
  before: { title: strings.freightContactTitle, points: [strings.freightCallFirst, strings.freightPayFirst] },
  /** The carrier is paid at the door, so the order amount has no shipping in it. */
  on_delivery: { title: strings.freightContactOnDeliveryTitle, points: [strings.freightCallFirst, strings.freightPayFirst] },
  /** The order is placed: only the freight cost is left to agree on. */
  after: { title: strings.freightContactAfterTitle, points: [strings.freightContactAfter] },
} as const;

/** Shipping whose cost is agreed by phone: what happens, and one tap to call the store. */
export function FreightContact({ stage }: { stage: keyof typeof TEXTS }) {
  const phone = publicEnv.NEXT_PUBLIC_CONTACT_PHONE;
  if (!phone) return null;
  const { title, points } = TEXTS[stage];
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-card border border-primary/40 bg-surface-raised p-3 text-sm text-fg sm:p-4">
      <p className="font-bold">{title}</p>
      <ul className="flex flex-col gap-2 leading-7">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2"><CircleCheck aria-hidden className="mt-1.5 size-4 shrink-0 text-success" />{point}</li>
        ))}
      </ul>
      <a
        href={telHref(phone)} aria-label={`${strings.freightCall} ${phone}`}
        className="transition-smooth flex min-h-12 flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-xl bg-primary px-4 py-2 font-bold text-primary-fg hover:bg-primary-strong active:scale-[0.98]"
      >
        <PhoneCall aria-hidden className="size-5" />
        {strings.freightCall}
        <span dir="ltr" className="text-base tabular-nums">{readable(phone)}</span>
      </a>
    </section>
  );
}
