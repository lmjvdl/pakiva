import { DocumentLoader } from "@/features/documents/components/document-loader";
import { ContractSheet } from "@/features/documents/components/contract-sheet";
import { contractDocSchema } from "@/features/documents/lib/schemas";

export const metadata = { title: "چاپ قرارداد اقساطی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <DocumentLoader path={`documents/contracts/${encodeURIComponent(id)}/`} schema={contractDocSchema}>
      {(doc) => <ContractSheet doc={doc} />}
    </DocumentLoader>
  );
}
