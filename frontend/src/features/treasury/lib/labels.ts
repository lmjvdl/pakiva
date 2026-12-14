export const voucherKindOptions = [
  { value: "receipt", label: "دریافت" },
  { value: "payment", label: "پرداخت" },
  { value: "transfer", label: "انتقال" },
  { value: "pos_settlement", label: "تسویه کارتخوان" },
];

export const partyKindOptions = [
  { value: "customer", label: "مشتری" },
  { value: "supplier", label: "تأمین‌کننده" },
  { value: "other", label: "سایر" },
];

export const moneyKindLabel: Record<string, string> = { cash: "صندوق", bank: "بانک", pos: "کارتخوان" };
