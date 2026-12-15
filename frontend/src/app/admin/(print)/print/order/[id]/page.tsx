import { DocumentLoader } from "@/features/documents/components/document-loader";
import { InvoiceSheet } from "@/features/documents/components/invoice-sheet";
import { invoiceDocSchema } from "@/features/documents/lib/schemas";

export const metadata = { title: "چاپ فاکتور سفارش" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <DocumentLoader path={`documents/orders/${encodeURIComponent(id)}/`} schema={invoiceDocSchema}>
      {(doc) => <InvoiceSheet doc={doc} />}
    </DocumentLoader>
  );
}
