import type { FieldDef } from "@/features/admin/lib/fields";
import { voucherKindOptions } from "@/features/treasury/lib/labels";

export type NewVoucherKind = "receipt" | "payment" | "transfer";

const moneySource = { path: "treasury/money-accounts/", valueKey: "account", labelKey: "name" };
const partySource = { path: "accounting/parties/", labelKey: "name", query: { is_active: "true" } };
const ledgerSource = { path: "accounting/accounts/", labelKey: "title", query: { is_postable: "true", is_active: "true" } };

export const voucherTitle: Record<NewVoucherKind, string> = { receipt: "ثبت دریافت", payment: "ثبت پرداخت", transfer: "انتقال بین حساب‌ها" };

/** Form fields of a new voucher; the counter side differs per kind. */
export function voucherFields(kind: NewVoucherKind): FieldDef[] {
  const base: FieldDef[] = [
    { name: "kind", label: "نوع", kind: "select", options: voucherKindOptions, readOnly: true },
    { name: "date", label: "تاریخ", kind: "date", required: true },
    { name: "amount", label: "مبلغ (تومان)", kind: "price", required: true },
    { name: "account", label: kind === "transfer" ? "از حساب" : kind === "receipt" ? "دریافت در" : "پرداخت از", kind: "select", required: true, optionsFrom: moneySource },
  ];
  const counter: FieldDef[] =
    kind === "transfer"
      ? [{ name: "counter_account", label: "به حساب", kind: "select", required: true, optionsFrom: moneySource }]
      : [
          { name: "party", label: "طرف‌حساب (مشتری/تأمین‌کننده)", kind: "select", optionsFrom: partySource, hint: "یا سرفصل مقابل را انتخاب کنید." },
          { name: "counter_account", label: "سرفصل مقابل", kind: "select", optionsFrom: ledgerSource, hint: "برای هزینه یا درآمد متفرقه؛ اگر طرف‌حساب انتخاب شده لازم نیست." },
        ];
  return [...base, ...counter, { name: "reference", label: "شماره پیگیری/مرجع", kind: "text", ltr: true }, { name: "description", label: "توضیحات", kind: "text", span: 2 }];
}

export const posSettleFields: FieldDef[] = [
  { name: "terminal", label: "کارتخوان", kind: "select", required: true, optionsFrom: { path: "treasury/pos-terminals/", labelKey: "name" } },
  { name: "date", label: "تاریخ واریز", kind: "date", required: true },
  { name: "amount", label: "مبلغ کل فروش تسویه‌شده (تومان)", kind: "price", required: true },
  { name: "fee", label: "کارمزد (تومان)", kind: "price", hint: "خالی بماند، طبق درصد کارمزد کارتخوان محاسبه می‌شود." },
  { name: "reference", label: "شماره پیگیری", kind: "text", ltr: true },
];

export const gatewaySettleFields: FieldDef[] = [
  { name: "source", label: "پرداخت‌کننده", kind: "select", required: true, options: [{ value: "gateway", label: "درگاه پرداخت اینترنتی" }, { value: "bnpl", label: "شرکت اقساط اعتباری (اسنپ‌پی، دیجی‌پی و ...)" }] },
  { name: "bank_account", label: "حساب بانکی واریز", kind: "select", required: true, optionsFrom: { path: "treasury/bank-accounts/", labelKey: "name" } },
  { name: "date", label: "تاریخ واریز", kind: "date", required: true },
  { name: "amount", label: "مبلغ کل فروش تسویه‌شده (تومان)", kind: "price", required: true },
  { name: "fee", label: "کارمزد درگاه (تومان)", kind: "price", hint: "اگر کارمزد ندارد خالی بماند." },
  { name: "reference", label: "شماره پیگیری", kind: "text", ltr: true },
];

export const reverseFields: FieldDef[] = [
  { name: "date", label: "تاریخ برگشت", kind: "date", required: true },
  { name: "reason", label: "دلیل برگشت", kind: "text", required: true, span: 2 },
];
