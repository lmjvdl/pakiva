"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, str } from "@/features/admin/lib/row";
import { kindOptions, kindTone, labelOf, natureOptions } from "@/features/accounting/lib/labels";

const fields: FieldDef[] = [
  { name: "code", label: "کد سرفصل", kind: "text", required: true, ltr: true },
  { name: "name", label: "نام سرفصل", kind: "text", required: true },
  { name: "parent", label: "سرفصل والد", kind: "select", optionsFrom: { path: "accounting/accounts/", labelKey: "title" }, hint: "برای ساخت زیرمجموعه (معین) والد را انتخاب کنید." },
  { name: "kind", label: "نوع", kind: "select", required: true, options: kindOptions },
  { name: "nature", label: "ماهیت", kind: "select", required: true, options: natureOptions },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

const columns: Column[] = [
  { key: "code", label: "کد", className: "font-mono text-xs", render: (row) => <span dir="ltr">{str(row, "code")}</span> },
  { key: "name", label: "نام", primary: true },
  { key: "kind", label: "نوع", render: (row) => <ToneBadge tone={kindTone[str(row, "kind")] ?? "neutral"}>{labelOf(kindOptions, str(row, "kind"))}</ToneBadge> },
  { key: "nature", label: "ماهیت", hideOnMobile: true, render: (row) => labelOf(natureOptions, str(row, "nature")) },
  { key: "is_postable", label: "سطح", hideOnMobile: true, render: (row) => (bool(row, "is_postable") ? "معین (قابل ثبت)" : "گروه/کل") },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

/** Chart of accounts: groups, kol and postable moein accounts. */
export function AccountsScreen() {
  return (
    <ResourceCrud
      title="سرفصل‌های حسابداری"
      description="درخت حساب‌ها. فقط سرفصل‌های سطح آخر (معین) سند می‌گیرند و سرفصل‌های سیستمی قابل حذف نیستند."
      endpoint="accounting/accounts/"
      columns={columns}
      fields={fields}
      searchable
    />
  );
}
