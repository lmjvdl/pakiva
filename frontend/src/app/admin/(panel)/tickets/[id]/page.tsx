import { TicketDetail } from "@/features/admin/resources/sales-screens";

export const metadata = { title: "تیکت" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <TicketDetail id={(await params).id} />;
}
