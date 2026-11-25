import { OrderDetail } from "@/features/admin/resources/sales-screens";

export const metadata = { title: "جزئیات سفارش" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <OrderDetail id={(await params).id} />;
}
