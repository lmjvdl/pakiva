import { MapPin, Store } from "lucide-react";

import { toPersianDigits } from "@/lib/format";
import { strings } from "@/lib/strings";
import type { Pickup } from "@/features/checkout/schemas";

interface PickupPanelProps {
  pickup: Pickup;
  confirmed: boolean;
  onConfirm: (confirmed: boolean) => void;
}

/** Store address and opening hours, shared by checkout and the order page. */
export function PickupDetails({ pickup }: { pickup: Pickup }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div>
        <h3 className="flex items-center gap-2 font-bold"><MapPin className="size-4 text-primary-ink" aria-hidden />{strings.pickupAddress}</h3>
        <p className="mt-1">{pickup.address}</p>
      </div>
      <div>
        <h3 className="font-bold">{strings.pickupHours}</h3>
        <ul className="mt-1 flex flex-col gap-1">
          {pickup.hours.map((range) => (
            <li key={range.from}>{strings.pickupHoursRange.replace("{from}", toPersianDigits(range.from)).replace("{to}", toPersianDigits(range.to))}</li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-fg-muted">{strings.pickupStoreOpen}</p>
      </div>
    </div>
  );
}

/** The pickup details plus the customer's explicit "I can come and collect it" confirmation. */
export function PickupPanel({ pickup, confirmed, onConfirm }: PickupPanelProps) {
  return (
    <section aria-label={strings.pickupAddress} className="flex flex-col gap-3 rounded-card border border-primary bg-primary-soft p-4 text-sm">
      <p className="flex items-start gap-2 text-fg-muted"><Store className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden />{pickup.note}</p>
      <PickupDetails pickup={pickup} />
      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-surface-raised p-3 font-medium">
        <input type="checkbox" checked={confirmed} onChange={(event) => onConfirm(event.target.checked)} className="mt-1 accent-primary" />
        {pickup.confirm_label}
      </label>
    </section>
  );
}
