import { z } from "zod";

import { isValidIban, normalizeIban } from "@/features/refund-account/lib/iban";

/** Account a refund is sent to; it has to belong to the person who placed the order. */
export const refundAccountShape = {
  refund_iban: z.string().trim().min(1, "شماره شبا را وارد کنید.").refine(isValidIban, "شماره شبا نامعتبر است. ۲۴ رقم بعد از IR را دوباره بررسی کنید.").transform(normalizeIban),
  refund_holder: z.string().trim().min(3, "نام و نام خانوادگی صاحب حساب را کامل وارد کنید.").max(100),
  owner_confirmed: z.boolean().refine(Boolean, "تأیید کنید که شبا به نام ثبت‌کننده‌ی سفارش است."),
};
export const refundAccountSchema = z.object(refundAccountShape);
export type RefundAccountInput = z.input<typeof refundAccountSchema>;
export type RefundAccount = z.output<typeof refundAccountSchema>;
