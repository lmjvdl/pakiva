import { StocktakeCountScreen } from "@/features/inventory/components/stocktake-count-screen";

export const metadata = { title: "شمارش انبارگردانی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <StocktakeCountScreen id={(await params).id} />;
}
