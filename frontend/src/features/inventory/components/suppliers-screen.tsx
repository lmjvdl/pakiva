"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";
import { formatNumber } from "@/lib/format";
import { suppliersTour } from "@/features/inventory/lib/tours";
import { Tour, TourHelpButton } from "@/features/onboarding/components/tour";
import { useTour } from "@/features/onboarding/hooks/use-tour";

const fields: FieldDef[] = [
  { name: "name", label: "نام تأمین‌کننده", kind: "text", required: true },
  { name: "phone", label: "تلفن", kind: "text", ltr: true },
  { name: "address", label: "آدرس", kind: "text", span: 2 },
  { name: "note", label: "توضیحات", kind: "textarea", span: 2 },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

const columns: Column[] = [
  { key: "name", label: "نام", primary: true },
  { key: "phone", label: "تلفن", className: "font-mono text-xs", render: (row) => str(row, "phone") || "—" },
  { key: "receipts_count", label: "تعداد رسیدها", render: (row) => formatNumber(num(row, "receipts_count")) },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

/** Vendors goods are bought from; picked when recording a receipt. */
export function SuppliersScreen() {
  const tour = useTour({ ...suppliersTour });
  return (
    <>
      <ResourceCrud
        title="تأمین‌کنندگان"
        description="فروشندگانی که کالا را از آن‌ها می‌خرید."
        endpoint="inventory/suppliers/"
        columns={columns}
        fields={fields}
        searchable
        actionsBefore={<TourHelpButton tour={tour} />}
        addTourId="supplier-new"
      />
      <Tour tour={tour} />
    </>
  );
}
