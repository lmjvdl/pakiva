import { z } from "zod";

import { toAsciiDigits } from "@/features/auth/schemas";

export const feedbackKinds = [
  { value: "suggestion", label: "پیشنهاد" },
  { value: "criticism", label: "انتقاد" },
  { value: "complaint", label: "شکایت" },
  { value: "praise", label: "تشکر و قدردانی" },
] as const;

export const feedbackTopics = [
  { value: "website", label: "سایت و تجربه‌ی کاربری" },
  { value: "products", label: "محصولات و تنوع کالا" },
  { value: "prices", label: "قیمت و تخفیف‌ها" },
  { value: "shipping", label: "ارسال و بسته‌بندی" },
  { value: "support", label: "پشتیبانی" },
  { value: "other", label: "سایر موارد" },
] as const;

export const MIN_MESSAGE_LENGTH = 15;
export const MAX_MESSAGE_LENGTH = 2000;
const MOBILE = /^09\d{9}$/;

export const feedbackFormSchema = z.object({
  kind: z.enum(["suggestion", "criticism", "complaint", "praise"]),
  topic: z.enum(["website", "products", "prices", "shipping", "support", "other"]),
  message: z
    .string()
    .trim()
    .min(MIN_MESSAGE_LENGTH, `متن پیام باید دست‌کم ${MIN_MESSAGE_LENGTH} نویسه باشد.`)
    .max(MAX_MESSAGE_LENGTH, `متن پیام حداکثر ${MAX_MESSAGE_LENGTH} نویسه است.`),
  satisfaction: z.number().int().min(1).max(5).nullable(),
  name: z.string().trim().max(80),
  mobile: z
    .string()
    .transform((value) => toAsciiDigits(value).trim())
    .refine((value) => value === "" || MOBILE.test(value), "شماره موبایل معتبر نیست."),
  email: z.string().trim().refine((value) => value === "" || z.email().safeParse(value).success, "ایمیل معتبر نیست."),
  /** Honeypot: real users never see or fill it. */
  website: z.string().max(200),
});
export type FeedbackFormInput = z.input<typeof feedbackFormSchema>;
export type FeedbackFormValues = z.output<typeof feedbackFormSchema>;

export const feedbackCreatedSchema = z.object({ code: z.string() }).nullable();

export const myFeedbackSchema = z.object({
  code: z.string(),
  kind: z.string(),
  kind_label: z.string(),
  topic_label: z.string(),
  message: z.string(),
  status: z.enum(["new", "reviewing", "resolved", "archived"]),
  status_label: z.string(),
  response: z.string(),
  responded_at: z.string().nullable(),
  created_at: z.string(),
});
export type MyFeedback = z.infer<typeof myFeedbackSchema>;
