import { InvoiceDocument } from "@/features/documents/components/document-views";

export const metadata = { title: "چاپ فاکتور سفارش" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDocument path={`documents/orders/${encodeURIComponent(id)}/`} />;
}
