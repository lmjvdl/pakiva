import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getAccessToken } from "@/features/auth/lib/session";
import { TicketChat } from "@/features/tickets/components/ticket-chat";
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
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myTickets, href: "/tickets" }, { name: ticket.number, href: `/tickets/${ticket.number}` }]} />
      <TicketChat initial={ticket} />
    </div>
  );
}
