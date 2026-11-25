import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getAccessToken } from "@/features/auth/lib/session";
import { Conversation } from "@/features/tickets/components/conversation";
import { ReplyForm } from "@/features/tickets/components/reply-form";
import { TicketActions } from "@/features/tickets/components/ticket-actions";
import { TicketStatusBadge } from "@/features/tickets/components/ticket-status-badge";
import { ticketDetailSchema } from "@/features/tickets/schemas";
import { ApiError, apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.myTickets, robots: { index: false } };

export default async function TicketPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=/tickets/${number}`);
  const ticket = await apiGet(`/support/tickets/${encodeURIComponent(number)}/`, ticketDetailSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myTickets, href: "/tickets" }, { name: ticket.number, href: `/tickets/${ticket.number}` }]} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-black">{ticket.subject}</h1>
          <p className="text-xs text-fg-muted">{strings.ticketNumber}: <span dir="ltr">{ticket.number}</span> · {ticket.department}</p>
        </div>
        <TicketStatusBadge ticket={ticket} />
      </div>
      <Conversation messages={ticket.messages} />
      {ticket.status !== "closed" && <ReplyForm number={ticket.number} />}
      <TicketActions ticket={ticket} />
    </div>
  );
}
