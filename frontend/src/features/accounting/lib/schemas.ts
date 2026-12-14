import { z } from "zod";

const amount = z.string().regex(/^\d*$/, "مبلغ معتبر وارد کنید.");

export const entryLineSchema = z.object({
  account: z.string().min(1, "سرفصل را انتخاب کنید."),
  debit: amount,
  credit: amount,
  description: z.string().max(300, "توضیح حداکثر ۳۰۰ نویسه باشد."),
});
export type EntryLineValues = z.infer<typeof entryLineSchema>;

export const entrySchema = z.object({
  date: z.string().min(1, "تاریخ سند را انتخاب کنید."),
  description: z.string().trim().min(1, "شرح سند الزامی است.").max(300, "شرح سند حداکثر ۳۰۰ نویسه باشد."),
  lines: z.array(entryLineSchema).min(2, "سند دست‌کم به دو ردیف نیاز دارد."),
});
export type EntryValues = z.infer<typeof entrySchema>;

const toAmount = (text: string): number => Number(text || "0");

/** Sum of a column of amounts typed as digit strings. */
export const columnTotal = (lines: EntryLineValues[], side: "debit" | "credit"): number =>
  lines.reduce((sum, line) => sum + toAmount(line[side]), 0);

export function entryPayload(values: EntryValues) {
  return {
    date: values.date,
    description: values.description,
    lines: values.lines.map((line) => ({
      account: Number(line.account), debit: toAmount(line.debit), credit: toAmount(line.credit), description: line.description,
    })),
  };
}
