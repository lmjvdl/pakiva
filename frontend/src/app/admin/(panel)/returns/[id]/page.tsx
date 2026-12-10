import { ReturnDetailScreen } from "@/features/admin/resources/returns/return-detail-screen";

export const metadata = { title: "جزئیات مرجوعی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReturnDetailScreen id={(await params).id} />;
}
