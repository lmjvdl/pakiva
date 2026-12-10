import { StockScreen } from "@/features/inventory/components/stock-screen";

export const metadata = { title: "موجودی کالاها" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return <StockScreen initialStatus={(await searchParams).status ?? ""} />;
}
