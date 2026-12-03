import { PhoneLink } from "@/components/ui/phone-link";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";

/** Support mobile number as a tap-to-call link; renders nothing when not configured. */
export function SupportPhone() {
  const phone = publicEnv.NEXT_PUBLIC_CONTACT_PHONE;
  if (!phone) return null;
  return (
    <div className="flex w-fit items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-fg-muted">
      <span>{strings.supportPhone}</span>
      <PhoneLink phone={phone} className="transition-smooth hover:text-primary-ink" />
    </div>
  );
}
