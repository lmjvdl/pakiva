import { MovementsScreen } from "@/features/inventory/components/movements-screen";

export const metadata = { title: "تاریخچه حرکات انبار" };

export default async function Page({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  return <MovementsScreen initialProduct={(await searchParams).product ?? ""} />;
}
