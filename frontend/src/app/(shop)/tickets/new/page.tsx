import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getAccessToken } from "@/features/auth/lib/session";
import { NewTicketForm } from "@/features/tickets/components/new-ticket-form";
import { SupportPhone } from "@/features/tickets/components/support-phone";
import { departmentSchema } from "@/features/tickets/schemas";
import { apiGet } from "@/lib/api/server";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.newTicket, robots: { index: false } };

export default async function NewTicketPage() {
  if (!(await getAccessToken())) redirect("/login?next=/tickets/new");
  const departments = await apiGet("/support/departments/", z.array(departmentSchema), { revalidate: 30 });
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Breadcrumbs items={[{ name: strings.profile, href: "/profile" }, { name: strings.myTickets, href: "/tickets" }, { name: strings.newTicket, href: "/tickets/new" }]} />
      <h1 className="text-xl font-black">{strings.newTicket}</h1>
      <SupportPhone />
      <NewTicketForm departments={departments} />
    </div>
  );
}
