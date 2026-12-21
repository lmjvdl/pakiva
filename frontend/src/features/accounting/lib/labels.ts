import type { Tone } from "@/features/admin/components/ui/tone-badge";

export const kindOptions = [
  { value: "asset", label: "دارایی" },
  { value: "liability", label: "بدهی" },
  { value: "equity", label: "حقوق صاحبان سرمایه" },
  { value: "revenue", label: "درآمد" },
  { value: "cost", label: "بهای تمام‌شده" },
  { value: "expense", label: "هزینه" },
];

export const natureOptions = [
  { value: "debit", label: "بدهکار" },
  { value: "credit", label: "بستانکار" },
];

export const labelOf = (options: { value: string; label: string }[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? value;

export const kindTone: Record<string, Tone> = { asset: "primary", liability: "warning", equity: "neutral", revenue: "success", cost: "danger", expense: "danger" };

const sourceLabels: Record<string, string> = {
  "order:paid": "پرداخت سفارش اینترنتی",
  "order:cancelled": "لغو سفارش پرداخت‌شده",
  "in_store_sale:sold": "فروش حضوری",
  "in_store_sale:voided": "برگشت فروش حضوری",
  "receipt:confirmed": "تأیید رسید ورود کالا",
  "return:refunded": "بازپرداخت مرجوعی",
  "stock_movement:posted": "ضایعات، مفقودی یا مغایرت انبار",
};

export const sourceLabel = (type: string, action: string): string => sourceLabels[`${type}:${action}`] ?? `${type} / ${action}`;
