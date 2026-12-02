import { Headset, Phone } from "lucide-react";
import Link from "next/link";

import { getAccessToken } from "@/features/auth/lib/session";
import { ticketSummarySchema } from "@/features/tickets/schemas";
import { apiGet } from "@/lib/api/server";
import { publicEnv } from "@/lib/env/public";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { telHref } from "@/features/layout/footer/footer-data";
import { strings } from "@/lib/strings";

/** Dashboard entry to the ticket system; shows counters for signed-in users. */
export async function SupportSection() {
  const landline = publicEnv.NEXT_PUBLIC_CONTACT_LANDLINE;
  const token = await getAccessToken();
  const summary = token
    ? await apiGet("/support/summary/", ticketSummarySchema, { token, revalidate: false }).catch(() => null)
    : null;
  return (
    <section className="defer-render relative flex flex-col items-start gap-4 overflow-hidden rounded-card border border-border bg-surface-raised p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <span aria-hidden className="pointer-events-none absolute -start-10 -top-12 size-40 rounded-full bg-primary opacity-10" />
      <div className="relative flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink">
          <Headset className="size-6" />
        </span>
        <div>
          <h2 className="font-bold">{strings.support}</h2>
          <p className="text-sm text-fg-muted">{strings.supportHint}</p>
          {landline && (
            <a href={telHref(landline)} dir="ltr" className="transition-smooth mt-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-primary-ink hover:opacity-70">
              <Phone className="size-4" aria-hidden />
              {toPersianDigits(landline)}
            </a>
          )}
          {summary && summary.open > 0 && (
            <p className="mt-1 text-xs text-primary-ink">
              {formatNumber(summary.open)} {strings.openTickets}
              {summary.answered > 0 && ` · ${formatNumber(summary.answered)} ${strings.newReplies}`}
            </p>
          )}
        </div>
      </div>
      <div className="relative flex gap-2">
        <Link href="/tickets/new" className="transition-smooth flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-fg shadow-card hover:bg-primary-strong">{strings.newTicket}</Link>
        <Link href="/tickets" className="transition-smooth flex min-h-11 items-center rounded-full bg-primary-soft px-5 text-sm font-bold text-primary-ink hover:bg-surface-sunken">{strings.myTickets}</Link>
      </div>
    </section>
  );
}
