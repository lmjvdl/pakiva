"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDay, formatNumber, formatToman } from "@/lib/format";
import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { DataTable } from "@/features/admin/components/ui/data-table";
import { Modal } from "@/features/admin/components/ui/modal";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import { useAdminList } from "@/features/admin/lib/use-admin-list";
import type { Row } from "@/features/admin/lib/api";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";
import { partyKindOptions } from "@/features/treasury/lib/labels";

const fields: FieldDef[] = [
  { name: "name", label: "نام", kind: "text", required: true },
  { name: "kind", label: "نوع", kind: "select", required: true, options: partyKindOptions },
  { name: "mobile", label: "موبایل", kind: "text", ltr: true },
  { name: "national_id", label: "کد ملی", kind: "text", ltr: true },
  { name: "note", label: "توضیحات", kind: "text", span: 2 },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

const statementColumns: Column[] = [
  { key: "date", label: "تاریخ", render: (row) => formatDay(str(row, "date")) },
  { key: "entry_number", label: "سند", render: (row) => formatNumber(num(row, "entry_number")) },
  { key: "description", label: "شرح", primary: true },
  { key: "debit", label: "بدهکار", render: (row) => (num(row, "debit") ? formatNumber(num(row, "debit")) : "—") },
  { key: "credit", label: "بستانکار", render: (row) => (num(row, "credit") ? formatNumber(num(row, "credit")) : "—") },
  { key: "balance", label: "مانده", render: (row) => formatNumber(num(row, "balance")) },
];

/** Balance sign: positive means the party owes the shop. */
const balanceText = (value: number) => (value > 0 ? `بدهکار ${formatToman(value)}` : value < 0 ? `بستانکار ${formatToman(-value)}` : "تسویه");

function Statement({ party }: { party: Row }) {
  const { rows, loading } = useAdminList(`accounting/parties/${str(party, "id")}/statement/`, {});
  return <DataTable columns={statementColumns} rows={rows} loading={loading} />;
}

const columns: Column[] = [
  { key: "name", label: "نام", primary: true },
  { key: "kind", label: "نوع", render: (row) => partyKindOptions.find((o) => o.value === str(row, "kind"))?.label ?? "" },
  { key: "mobile", label: "موبایل", className: "font-mono text-xs", render: (row) => str(row, "mobile") || "—" },
  { key: "balance", label: "مانده", render: (row) => balanceText(num(row, "balance")) },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

/** Customers, suppliers and others the shop has a running balance with. */
export function PartiesScreen() {
  const [viewing, setViewing] = useState<Row | null>(null);
  return (
    <>
      <ResourceCrud
        title="طرف‌حساب‌ها" description="مشتریان و تأمین‌کنندگانی که مانده‌ی حساب دارند (حساب تفصیلی)." endpoint="accounting/parties/"
        columns={columns} fields={fields} searchable
        extraActions={(row) => <Button variant="ghost" className="h-8 px-2 text-xs" onClick={() => setViewing(row)}>صورت‌حساب</Button>}
      />
      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing ? `صورت‌حساب ${str(viewing, "name")}` : ""} wide>
        {viewing && <Statement party={viewing} />}
      </Modal>
    </>
  );
}
