import { InvoiceDocument } from "@/features/documents/components/document-views";

export const metadata = { title: "چاپ فاکتور فروش حضوری" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDocument path={`documents/in-store-sales/${encodeURIComponent(id)}/`} />;
}
