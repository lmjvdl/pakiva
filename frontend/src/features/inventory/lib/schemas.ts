import { z } from "zod";

import type { Direction } from "@/features/inventory/lib/labels";

const digits = (message: string) => z.string().regex(/^\d+$/, message);
const positive = (message: string) => digits(message).refine((value) => Number(value) > 0, message);

export const adjustSchema = z.object({
  variant: z.string(),
  kind: z.string().min(1, "دلیل تغییر را انتخاب کنید."),
  direction: z.enum(["in", "out"]),
  quantity: positive("تعداد را به‌صورت عدد بزرگ‌تر از صفر وارد کنید."),
  note: z.string().max(300, "توضیح حداکثر ۳۰۰ نویسه باشد."),
});
export type AdjustValues = z.infer<typeof adjustSchema>;

/** Signed stock change sent to the API. */
export const signedDelta = (direction: Direction, quantity: string): number => (direction === "in" ? 1 : -1) * Number(quantity);

export const reorderSchema = z.object({ reorder_level: digits("حد سفارش را به‌صورت عدد وارد کنید.") });
export type ReorderValues = z.infer<typeof reorderSchema>;

export const receiptLineSchema = z.object({
  product: z.string().min(1, "کالا را انتخاب کنید."),
  variant: z.string(),
  quantity: positive("تعداد معتبر وارد کنید."),
  unit_cost: digits("قیمت خرید معتبر وارد کنید."),
  serials: z.string(),
});

export const receiptSchema = z.object({
  supplier: z.string(),
  invoice_number: z.string().max(60, "شماره فاکتور حداکثر ۶۰ نویسه باشد."),
  note: z.string().max(300, "توضیح حداکثر ۳۰۰ نویسه باشد."),
  lines: z.array(receiptLineSchema).min(1, "حداقل یک کالا به رسید اضافه کنید."),
});
export type ReceiptValues = z.infer<typeof receiptSchema>;
export type ReceiptLineValues = z.infer<typeof receiptLineSchema>;

export const stocktakeSchema = z.object({
  title: z.string().max(150, "عنوان حداکثر ۱۵۰ نویسه باشد."),
  note: z.string().max(300, "توضیح حداکثر ۳۰۰ نویسه باشد."),
  category: z.string(),
  brand: z.string(),
});
export type StocktakeValues = z.infer<typeof stocktakeSchema>;

export const stocktakeEditSchema = stocktakeSchema.pick({ title: true, note: true });
export type StocktakeEditValues = z.infer<typeof stocktakeEditSchema>;

/** One serial/IMEI per line of the text area, blanks dropped. */
export const splitSerials = (text: string): string[] => text.split("\n").map((item) => item.trim()).filter(Boolean);

/** API payload of a receipt form. Empty optional ids are omitted/nullified. */
export function receiptPayload(values: ReceiptValues) {
  return {
    supplier: values.supplier ? Number(values.supplier) : null,
    invoice_number: values.invoice_number,
    note: values.note,
    lines: values.lines.map((line) => ({
      product: Number(line.product),
      variant: line.variant ? Number(line.variant) : null,
      quantity: Number(line.quantity),
      unit_cost: Number(line.unit_cost),
      serials: splitSerials(line.serials),
    })),
  };
}

export function stocktakePayload(values: StocktakeValues) {
  return {
    title: values.title,
    note: values.note,
    category: values.category ? Number(values.category) : null,
    brand: values.brand ? Number(values.brand) : null,
  };
}

export const receiptLineTotal = (line: Pick<ReceiptLineValues, "quantity" | "unit_cost">): number =>
  (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0);
