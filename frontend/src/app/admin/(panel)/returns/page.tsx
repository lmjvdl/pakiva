import { ReturnsScreen } from "@/features/admin/resources/returns/return-list-screen";

export const metadata = { title: "مرجوعی‌ها" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return <ReturnsScreen initialStatus={(await searchParams).status ?? ""} />;
}
