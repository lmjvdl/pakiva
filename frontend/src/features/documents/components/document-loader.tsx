"use client";

import type { ReactNode } from "react";
import type { z } from "zod";

import { PrintFrame } from "@/features/documents/components/print-frame";
import { useReport } from "@/features/accounting/lib/use-report";

interface DocumentLoaderProps<T extends z.ZodType> {
  path: string;
  schema: T;
  children: (doc: z.infer<T>) => ReactNode;
}

/** Fetch a printable document and render it on a print frame. */
export function DocumentLoader<T extends z.ZodType>({ path, schema, children }: DocumentLoaderProps<T>) {
  const { data, loading } = useReport(path, schema);
  if (loading) return <p className="p-8 text-center">در حال آماده‌سازی سند…</p>;
  if (!data) return <p className="p-8 text-center">سند یافت نشد.</p>;
  return <PrintFrame>{children(data)}</PrintFrame>;
}
