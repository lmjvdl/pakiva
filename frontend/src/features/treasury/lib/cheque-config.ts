import type { FieldDef } from "@/features/admin/lib/fields";

export const chequeStatusOptions = [
  { value: "in_hand", label: "در دست" },
  { value: "deposited", label: "واگذار شده به بانک" },
  { value: "cleared", label: "وصول شده" },
  { value: "bounced", label: "برگشتی" },
  { value: "endorsed", label: "خرج شده" },
  { value: "returned", label: "عودت داده شده" },
  { value: "issued", label: "صادر شده" },
  { value: "paid", label: "پاس شده" },
  { value: "cancelled", label: "ابطال شده" },
];

export const chequeDirectionOptions = [
  { value: "received", label: "دریافتی" },
  { value: "issued", label: "پرداختی" },
];

export const chequeKindOptions = [
  { value: "cheque", label: "چک" },
  { value: "promissory", label: "سفته" },
];

const dateField: FieldDef = { name: "date", label: "تاریخ", kind: "date", required: true };
const bankSource = { path: "treasury/bank-accounts/", labelKey: "name" };

export interface ChequeAction {
  path: string;
  label: string;
  fields: FieldDef[];
}

const action = (path: string, label: string, extra: FieldDef[] = []): ChequeAction => ({ path, label, fields: [dateField, ...extra] });

/** Next steps offered for a cheque in a given status (mirrors the backend transition table). */
export const chequeActions: Record<string, ChequeAction[]> = {
  in_hand: [
    action("deposit", "واگذاری به بانک", [{ name: "bank_account", label: "حساب بانکی", kind: "select", required: true, optionsFrom: bankSource }]),
    action("endorse", "خرج کردن", [{ name: "party", label: "خرج به (تأمین‌کننده)", kind: "select", required: true, optionsFrom: { path: "accounting/parties/", labelKey: "name", query: { kind: "supplier" } } }]),
    action("return", "عودت به مشتری"),
  ],
  deposited: [action("clear", "وصول شد"), action("bounce", "برگشت خورد", [{ name: "note", label: "دلیل برگشت", kind: "text", span: 2 }])],
  bounced: [action("take-back", "بازگشت به دست")],
  issued: [action("pay", "پاس شد"), action("cancel", "ابطال")],
};

export const chequeCreateFields = (direction: "received" | "issued"): FieldDef[] => [
  { name: "direction", label: "نوع", kind: "select", options: chequeDirectionOptions, readOnly: true },
  { name: "kind", label: "چک یا سفته", kind: "select", required: true, options: chequeKindOptions },
  { name: "party", label: direction === "received" ? "مشتری (برگه‌دهنده)" : "تأمین‌کننده (گیرنده)", kind: "select", required: true, optionsFrom: { path: "accounting/parties/", labelKey: "name", query: { kind: direction === "received" ? "customer" : "supplier" } } },
  { name: "amount", label: "مبلغ (تومان)", kind: "price", required: true },
  { name: "date", label: "تاریخ ثبت", kind: "date", required: true },
  { name: "due_date", label: "سررسید", kind: "date", required: true },
  { name: "number", label: "شماره چک/سفته", kind: "text", required: true, ltr: true },
  { name: "sayad_id", label: "شناسه صیاد (۱۶ رقم)", kind: "text", ltr: true },
  ...(direction === "received"
    ? [{ name: "bank_name", label: "بانک صادرکننده", kind: "text" } as FieldDef, { name: "holder_name", label: "نام صاحب حساب", kind: "text" } as FieldDef]
    : [{ name: "bank_account", label: "از حساب بانکی", kind: "select", required: true, optionsFrom: bankSource } as FieldDef]),
  { name: "description", label: "توضیحات", kind: "text", span: 2 },
];
