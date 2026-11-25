import { TicketsScreen } from "@/features/admin/resources/sales-screens";

export const metadata = { title: "تیکت‌ها" };

export default async function Page({ searchParams }: { searchParams: Promise<{ overdue?: string }> }) {
  return <TicketsScreen initialOverdue={(await searchParams).overdue === "true"} />;
}
