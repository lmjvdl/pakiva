"use client";

import { ResourceCrud } from "@/features/admin/components/forms/resource-crud";
import type { Column } from "@/features/admin/components/ui/data-table";
import { ToneBadge } from "@/features/admin/components/ui/tone-badge";
import type { FieldDef } from "@/features/admin/lib/fields";
import { bool, num, str } from "@/features/admin/lib/row";
import { formatToman } from "@/lib/format";

export type MoneyAccountKind = "cash-boxes" | "bank-accounts" | "pos-terminals";

const active: FieldDef = { name: "is_active", label: "فعال", kind: "checkbox" };

const config: Record<MoneyAccountKind, { title: string; description: string; fields: FieldDef[] }> = {
  "cash-boxes": {
    title: "صندوق‌ها",
    description: "هر صندوق یک سرفصل حسابداری جدا دارد و مانده‌اش از اسناد محاسبه می‌شود.",
    fields: [{ name: "name", label: "نام صندوق", kind: "text", required: true }, active],
  },
  "bank-accounts": {
    title: "حساب‌های بانکی",
    description: "حساب‌های بانکی فروشگاه؛ برای هرکدام تطبیق بانکی انجام می‌شود.",
    fields: [
      { name: "name", label: "نام حساب", kind: "text", required: true },
      { name: "bank_name", label: "بانک", kind: "text" },
      { name: "account_number", label: "شماره حساب", kind: "text", ltr: true },
      { name: "iban", label: "شماره شبا", kind: "text", ltr: true },
      { name: "holder_name", label: "نام صاحب حساب", kind: "text" },
      { name: "card_number", label: "شماره کارت", kind: "text", ltr: true },
      { name: "print_on_documents", label: "روی فاکتور و برگه اقساط چاپ شود", kind: "checkbox", span: 2 },
      active,
    ],
  },
  "pos-terminals": {
    title: "کارتخوان‌ها",
    description: "فروش کارتی تا زمان واریز بانک در حساب «وجوه در راه» همان کارتخوان می‌ماند.",
    fields: [
      { name: "name", label: "نام کارتخوان", kind: "text", required: true },
      { name: "bank_account", label: "حساب بانکی واریز", kind: "select", required: true, optionsFrom: { path: "treasury/bank-accounts/", labelKey: "name" } },
      { name: "fee_percent", label: "درصد کارمزد", kind: "number", required: true, ltr: true, hint: "مثلاً 0.5" },
      active,
    ],
  },
};

const columns: Column[] = [
  { key: "name", label: "نام", primary: true },
  { key: "account_code", label: "کد حساب", className: "font-mono text-xs", render: (row) => <span dir="ltr">{str(row, "account_code")}</span> },
  { key: "balance", label: "مانده", render: (row) => formatToman(num(row, "balance")) },
  { key: "is_active", label: "وضعیت", render: (row) => <ToneBadge tone={bool(row, "is_active") ? "success" : "neutral"}>{bool(row, "is_active") ? "فعال" : "غیرفعال"}</ToneBadge> },
];

/** Cash boxes, bank accounts and POS terminals share one CRUD shape. */
export function MoneyAccountsScreen({ kind }: { kind: MoneyAccountKind }) {
  const { title, description, fields } = config[kind];
  return <ResourceCrud title={title} description={description} endpoint={`treasury/${kind}/`} columns={columns} fields={fields} searchable />;
}
