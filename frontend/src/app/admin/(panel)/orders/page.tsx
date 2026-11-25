import { OrdersScreen } from "@/features/admin/resources/sales-screens";

export const metadata = { title: "سفارش‌ها" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return <OrdersScreen initialStatus={(await searchParams).status ?? ""} />;
}
