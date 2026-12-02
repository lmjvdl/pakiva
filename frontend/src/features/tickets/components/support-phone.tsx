import { Phone } from "lucide-react";

import { telHref } from "@/features/layout/footer/footer-data";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";

/** Support mobile number as a tap-to-call link; renders nothing when not configured. */
export function SupportPhone() {
  const phone = publicEnv.NEXT_PUBLIC_CONTACT_PHONE;
  if (!phone) return null;
  return (
    <a
      href={telHref(phone)}
      className="transition-smooth flex w-fit items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-fg-muted hover:border-primary hover:text-primary-ink"
    >
      <Phone aria-hidden className="size-4" />
      <span>{strings.supportPhone}</span>
      <span dir="ltr">{phone}</span>
    </a>
  );
}
