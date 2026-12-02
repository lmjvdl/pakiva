import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { paginatedSchema } from "@/features/catalog/schemas";
import { getAccessToken } from "@/features/auth/lib/session";
import { TicketStatusBadge } from "@/features/tickets/components/ticket-status-badge";
import { SupportPhone } from "@/features/tickets/components/support-phone";
import { ticketListItemSchema } from "@/features/tickets/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { formatDateTime } from "@/lib/format";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.myTickets, robots: { index: false } };

export default async function TicketsPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/tickets");
  const tickets = await apiGet("/support/tickets/", paginatedSchema(ticketListItemSchema), { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/tickets");
    throw error;
  });
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myTickets, href: "/tickets" }]} />
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">{strings.myTickets}</h1>
        <Link href="/tickets/new" className="transition-smooth rounded-xl bg-primary px-4 py-2 text-sm text-primary-fg hover:bg-primary-strong">{strings.newTicket}</Link>
      </div>
      <SupportPhone />
      {tickets.results.length === 0 ? (
        <p className="text-fg-muted">{strings.noTickets}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tickets.results.map((ticket) => (
            <li key={ticket.number}>
              <Link href={`/tickets/${ticket.number}`} className="transition-smooth flex items-center justify-between gap-3 rounded-card border border-border bg-surface-raised p-4 hover:shadow-card">
                <span className="flex min-w-0 flex-col gap-1 text-sm">
                  <b className="truncate">{ticket.subject}</b>
                  <span className="text-xs text-fg-muted">{ticket.department} · {formatDateTime(ticket.last_activity_at)}</span>
                </span>
                <TicketStatusBadge ticket={ticket} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
