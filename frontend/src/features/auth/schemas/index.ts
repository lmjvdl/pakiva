import { z } from "zod";

import { publicEnv } from "@/lib/env/public";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian/Arabic-Indic digits to ASCII. */
export function toAsciiDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (char) => {
    const index = PERSIAN_DIGITS.indexOf(char);
    return String(index >= 0 ? index : ARABIC_DIGITS.indexOf(char));
  });
}

export const mobileSchema = z
  .string()
  .transform((value) => toAsciiDigits(value).trim())
  .pipe(z.string().regex(/^09\d{9}$/, "شماره موبایل معتبر نیست."));

export const codeSchema = z
  .string()
  .transform((value) => toAsciiDigits(value).trim())
  .pipe(z.string().regex(new RegExp(`^\\d{${publicEnv.NEXT_PUBLIC_OTP_LENGTH}}$`), "کد تأیید معتبر نیست."));

export const requestOtpSchema = z.object({ mobile: mobileSchema });
export const verifyOtpSchema = z.object({ mobile: mobileSchema, code: codeSchema });

export type RequestOtpInput = z.input<typeof requestOtpSchema>;
export type VerifyOtpInput = z.input<typeof verifyOtpSchema>;

export const userSchema = z.object({
  id: z.number(),
  mobile: z.string().nullable(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  is_superuser: z.boolean(),
  /** Codenames held through roles; empty for customers and for superusers, who need none. */
  permissions: z.array(z.string()).default([]),
});

export const sessionResponseSchema = z.object({ user: userSchema });
export type User = z.infer<typeof userSchema>;

/** `data` of the OTP-request response: only present in the backend's test-only fake mode. */
export const otpRequestResponseSchema = z.object({ fake_code: z.string() }).nullable();
