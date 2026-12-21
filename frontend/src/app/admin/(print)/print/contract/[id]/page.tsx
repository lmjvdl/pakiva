import { ContractDocument } from "@/features/documents/components/document-views";

export const metadata = { title: "چاپ قرارداد اقساطی" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContractDocument path={`documents/contracts/${encodeURIComponent(id)}/`} />;
}
