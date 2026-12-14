"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { adminAction, type Row } from "@/features/admin/lib/api";
import { num, str } from "@/features/admin/lib/row";
import { sourceLabel } from "@/features/accounting/lib/labels";

/** Events (sales, receipts, refunds...) that could not be booked yet; fix the cause, then retry. */
export function PostingFailuresScreen() {
  const [version, setVersion] = useState(0);
  const retry = async (row: Row) => {
    const result = await adminAction("POST", `accounting/posting-failures/${str(row, "id")}/retry/`);
    if (result.ok) setVersion((v) => v + 1);
  };
  const columns: Column[] = [
    { key: "source_type", label: "رویداد", primary: true, render: (row) => sourceLabel(str(row, "source_type"), str(row, "action")) },
    { key: "source_id", label: "شناسه", render: (row) => <span dir="ltr">{str(row, "source_id")}</span> },
    { key: "error", label: "دلیل" },
    { key: "attempts", label: "دفعات تلاش", render: (row) => num(row, "attempts") },
    { key: "created_at", label: "زمان", render: (row) => formatDateTime(str(row, "created_at")) },
    { key: "actions", label: "", render: (row) => <Button variant="soft" className="h-8 px-3 text-xs" onClick={() => void retry(row)}>تلاش دوباره</Button> },
  ];
  return (
    <div>
      <PageHeader title="رویدادهای ثبت‌نشده" description="فروش، رسید یا مرجوعی‌ای که سند حسابداری‌اش ساخته نشد (مثلاً سال مالی یا صندوق تعریف نشده بود). علت را رفع کنید و دوباره تلاش کنید؛ فروش فروشگاه هیچ‌وقت به‌خاطر حسابداری متوقف نمی‌شود." />
      <ResourceList key={version} endpoint="accounting/posting-failures/" columns={columns} />
    </div>
  );
}
