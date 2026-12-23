import type { FieldDef } from "@/features/admin/lib/fields";

const moneyAccount = { path: "treasury/money-accounts/", valueKey: "account", labelKey: "name" };
const dateField: FieldDef = { name: "date", label: "تاریخ", kind: "date", required: true };

export const contractStatusOptions = [
  { value: "active", label: "فعال" },
  { value: "settled", label: "تسویه شده" },
  { value: "cancelled", label: "لغو شده" },
];

export const planFields: FieldDef[] = [
  { name: "name", label: "نام طرح", kind: "text", required: true },
  { name: "method", label: "روش محاسبه سود", kind: "select", required: true, options: [{ value: "flat", label: "ثابت (روی اصل مبلغ)" }, { value: "reducing", label: "کاهشی (روی مانده)" }] },
  { name: "monthly_percent", label: "سود ماهانه (درصد)", kind: "number", required: true, ltr: true },
  { name: "min_months", label: "حداقل تعداد اقساط", kind: "number", required: true, ltr: true, stepper: false },
  { name: "max_months", label: "حداکثر تعداد اقساط", kind: "number", required: true, ltr: true, stepper: false },
  { name: "min_down_percent", label: "حداقل پیش‌پرداخت (درصد)", kind: "number", required: true, ltr: true },
  { name: "rounding_unit", label: "رند کردن قسط (تومان)", kind: "number", required: true, ltr: true, stepper: false },
  { name: "grace_days", label: "مهلت بدون جریمه (روز)", kind: "number", required: true, ltr: true, stepper: false },
  { name: "late_monthly_percent", label: "جریمه دیرکرد ماهانه (درصد)", kind: "number", required: true, ltr: true },
  { name: "late_cap_percent", label: "سقف جریمه (درصد از مبلغ)", kind: "number", required: true, ltr: true },
  { name: "early_discount_percent", label: "بخشودگی سود در تسویه زودتر (درصد)", kind: "number", required: true, ltr: true },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];

export const contractFields: FieldDef[] = [
  { name: "party", label: "مشتری", kind: "select", required: true, optionsFrom: { path: "accounting/parties/", labelKey: "name", query: { kind: "customer" } } },
  { name: "plan", label: "طرح اقساطی", kind: "select", required: true, optionsFrom: { path: "installments/plans/", labelKey: "name", query: { is_active: "true" } } },
  { name: "product", label: "کالا", kind: "select", required: true, optionsFrom: { path: "catalog/products/", labelKey: "title" } },
  { name: "variant", label: "تنوع / رنگ", kind: "variant", variantOf: "product" },
  { name: "quantity", label: "تعداد", kind: "number", required: true, ltr: true, stepper: false },
  { name: "unit_price", label: "قیمت نقدی هر واحد (تومان)", kind: "price", required: true, ltr: true },
  { name: "serial", label: "سریال / IMEI (اختیاری)", kind: "text", ltr: true },
  { name: "months", label: "تعداد اقساط", kind: "number", required: true, ltr: true, stepper: false },
  { name: "down_payment", label: "پیش‌پرداخت (تومان)", kind: "price", required: true, ltr: true },
  { name: "down_payment_account", label: "دریافت پیش‌پرداخت در", kind: "select", optionsFrom: moneyAccount },
  { name: "contract_date", label: "تاریخ قرارداد", kind: "date", required: true },
  { name: "first_due_date", label: "سررسید قسط اول", kind: "date", required: true },
  { name: "guarantor_name", label: "نام ضامن (اختیاری)", kind: "text" },
  { name: "guarantor_mobile", label: "موبایل ضامن", kind: "text", ltr: true },
  { name: "note", label: "توضیحات", kind: "text", span: 2 },
];

/** Nest the flat form values into the item and guarantor lists the API expects. */
export function contractPayload(flat: Record<string, unknown>): Record<string, unknown> {
  const { product, variant, quantity, unit_price, serial, guarantor_name, guarantor_mobile, ...rest } = flat;
  const guarantors = typeof guarantor_name === "string" && guarantor_name !== "" ? [{ name: guarantor_name, mobile: guarantor_mobile ?? "" }] : [];
  return { ...rest, items: [{ product, variant: variant ?? null, quantity, unit_price, serial }], guarantors };
}

export const collectFields: FieldDef[] = [
  { name: "amount", label: "مبلغ دریافتی (تومان)", kind: "price", required: true, ltr: true },
  { name: "late_fee_amount", label: "از این مبلغ، جریمه دیرکرد", kind: "price", ltr: true },
  { name: "account", label: "دریافت در", kind: "select", required: true, optionsFrom: moneyAccount },
  dateField,
  { name: "reference", label: "شماره پیگیری", kind: "text", ltr: true },
];

export const settleFields: FieldDef[] = [
  { name: "account", label: "دریافت در", kind: "select", required: true, optionsFrom: moneyAccount },
  dateField,
  { name: "reference", label: "شماره پیگیری", kind: "text", ltr: true },
];
