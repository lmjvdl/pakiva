import { ProductsScreen } from "@/features/admin/resources/products";

export const metadata = { title: "محصولات" };

export default async function Page({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  return <ProductsScreen initialLow={(await searchParams).low === "true"} />;
}
