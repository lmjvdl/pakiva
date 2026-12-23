import type { Tone } from "@/features/admin/components/ui/tone-badge";

export type StockStatus = "out" | "low" | "ok";

export const statusMeta: Record<StockStatus, { label: string; tone: Tone }> = {
  out: { label: "ناموجود", tone: "danger" },
  low: { label: "کم‌موجودی", tone: "warning" },
  ok: { label: "موجود", tone: "success" },
};

export const statusOptions = (Object.keys(statusMeta) as StockStatus[]).map((value) => ({ value, label: statusMeta[value].label }));

export const isStockStatus = (value: string): value is StockStatus => value in statusMeta;

export type Direction = "in" | "out";

export interface AdjustKind {
  value: string;
  label: string;
  /** Fixed direction, or null when the person chooses increase/decrease. */
  direction: Direction | null;
  hint: string;
}

export const defaultAdjustKind: AdjustKind = { value: "adjustment", label: "اصلاح موجودی", direction: null, hint: "برای اصلاح اشتباه ثبت یا اختلاف شمارش." };

/** Reasons offered for a manual stock change (receipts, orders and stocktakes have their own flows). */
export const adjustKinds: AdjustKind[] = [
  defaultAdjustKind,
  { value: "damage", label: "ضایعات و خرابی", direction: "out", hint: "کالای آسیب‌دیده یا خراب که قابل فروش نیست." },
  { value: "loss", label: "مفقودی", direction: "out", hint: "کالایی که پیدا نمی‌شود." },
  { value: "return", label: "مرجوعی مشتری", direction: "in", hint: "کالایی که مشتری برگردانده و قابل فروش است." },
];

export const movementKindOptions = [
  { value: "initial", label: "موجودی اولیه" },
  { value: "receipt", label: "ورود کالا" },
  { value: "order_reserve", label: "رزرو برای سفارش" },
  { value: "order_release", label: "آزادسازی سفارش" },
  { value: "manual_edit", label: "ویرایش دستی موجودی" },
  { value: "adjustment", label: "تعدیل" },
  { value: "in_store_sale", label: "فروش حضوری" },
  { value: "in_store_sale_undo", label: "برگشت فروش حضوری" },
  { value: "damage", label: "ضایعات و خرابی" },
  { value: "loss", label: "مفقودی" },
  { value: "return", label: "مرجوعی مشتری" },
  { value: "stocktake", label: "انبارگردانی" },
  { value: "reconciliation", label: "اصلاح ناهمخوانی" },
  { value: "reclassify", label: "جابه‌جایی بین تنوع‌ها" },
];

export const receiptStatusTone: Record<string, Tone> = { draft: "warning", confirmed: "success" };
export const stocktakeStatusTone: Record<string, Tone> = { open: "primary", applied: "success", cancelled: "neutral" };

export const receiptStatusOptions = [{ value: "draft", label: "پیش‌نویس" }, { value: "confirmed", label: "تأییدشده" }];
export const stocktakeStatusOptions = [{ value: "open", label: "در حال شمارش" }, { value: "applied", label: "اعمال‌شده" }, { value: "cancelled", label: "لغوشده" }];
