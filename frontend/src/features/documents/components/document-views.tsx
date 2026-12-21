"use client";

import { ContractSheet } from "@/features/documents/components/contract-sheet";
import { DocumentLoader } from "@/features/documents/components/document-loader";
import { InvoiceSheet } from "@/features/documents/components/invoice-sheet";
import { contractDocSchema, invoiceDocSchema } from "@/features/documents/lib/schemas";

/*
 * Server pages may only pass serializable props to client components, so the render functions live here, next to the
 * loader, and the pages pass just the API path.
 */

export function InvoiceDocument({ path }: { path: string }) {
  return <DocumentLoader path={path} schema={invoiceDocSchema}>{(doc) => <InvoiceSheet doc={doc} />}</DocumentLoader>;
}

export function ContractDocument({ path }: { path: string }) {
  return <DocumentLoader path={path} schema={contractDocSchema}>{(doc) => <ContractSheet doc={doc} />}</DocumentLoader>;
}
