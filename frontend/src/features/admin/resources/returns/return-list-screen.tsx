"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { ResourceList } from "@/features/admin/components/forms/resource-list";
import type { Column } from "@/features/admin/components/ui/data-table";
import { FilterSelect } from "@/features/admin/components/ui/filter-select";
import { PageHeader } from "@/features/admin/components/ui/page-header";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { num, str } from "@/features/admin/lib/row";
import { returnStatusOptions, returnStatusTone } from "@/features/admin/resources/returns/return-options";
import { formatDateTime, formatToman } from "@/lib/format";

const columns: Column[] = [
  { key: "number", label: "شماره", className: "font-mono text-xs" },
  { key: "order_number", label: "سفارش", className: "font-mono text-xs" },
  { key: "customer_mobile", label: "مشتری", className: "font-mono text-xs" },
  { key: "created_at", label: "تاریخ", render: (r) => <span className="text-xs">{formatDateTime(str(r, "created_at"))}</span> },
  { key: "refund_amount", label: "مبلغ بازپرداخت", render: (r) => (num(r, "refund_amount") ? formatToman(num(r, "refund_amount")) : "—") },
  { key: "status", label: "وضعیت", render: (r) => <ToneBadge tone={returnStatusTone[str(r, "status")] ?? "neutral"}>{str(r, "status_label")}</ToneBadge> },
];

export function ReturnsScreen({ initialStatus }: { initialStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  return (
    <div>
      <PageHeader title="مرجوعی‌ها" description="درخواست‌های مرجوعی مشتریان؛ از بررسی تا بازپرداخت." />
      <ResourceList
        endpoint="returns/requests/" columns={columns} params={{ status: status || undefined }} resetKey={status} searchable
        onRowClick={(row) => router.push(`/admin/returns/${str(row, "id")}`)}
        filters={<FilterSelect label="وضعیت" value={status} options={returnStatusOptions} onChange={setStatus} />}
      />
    </div>
  );
}
