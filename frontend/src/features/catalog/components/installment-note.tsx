import { CalendarClock } from "lucide-react";

import type { InstallmentOffer } from "@/features/catalog/schemas";
import { formatNumber, formatToman } from "@/lib/format";
import { strings } from "@/lib/strings";

/** Buying on credit under the product price: what is paid now and every month, per gateway. */
export function InstallmentNote({ offers }: { offers: InstallmentOffer[] }) {
  if (offers.length === 0) return null;
  return (
    <section aria-label={strings.installmentTitle} className="flex flex-col gap-2 rounded-card border border-border bg-surface-raised p-3">
      <h2 className="flex items-center gap-2 text-sm font-bold"><CalendarClock aria-hidden className="size-4 text-primary-ink" />{strings.installmentTitle}</h2>
      <ul className="flex flex-col divide-y divide-border">
        {offers.map((offer) => (
          <li key={offer.kind} className="flex flex-col gap-1 py-2 text-sm first:pt-0 last:pb-0">
            <span className="text-xs text-fg-muted">{offer.gateway}</span>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>{strings.installmentMonths(formatNumber(offer.months))}</span>
              <b>{formatToman(offer.monthly)}</b>
            </span>
            {offer.down_payment > 0 && (
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span>{strings.installmentDown}</span>
                <b>{formatToman(offer.down_payment)}</b>
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs leading-6 text-fg-muted">{strings.installmentHint}</p>
    </section>
  );
}

/** One line for product cards: the lowest monthly installment. */
export function InstallmentLine({ offers }: { offers: InstallmentOffer[] }) {
  if (offers.length === 0) return null;
  const monthly = Math.min(...offers.map((offer) => offer.monthly));
  return <p className="mt-1 text-xs text-fg-muted">{strings.installmentFrom(formatToman(monthly))}</p>;
}
