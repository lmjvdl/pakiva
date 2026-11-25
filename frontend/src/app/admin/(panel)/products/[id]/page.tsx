import { ProductEditor } from "@/features/admin/resources/products";

export const metadata = { title: "ویرایش محصول" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ProductEditor id={(await params).id} />;
}
