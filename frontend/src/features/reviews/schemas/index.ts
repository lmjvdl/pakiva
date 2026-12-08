import { z } from "zod";

import { moderationStatusSchema } from "@/features/community/schemas";

export const MAX_POINTS = 5;
export const MIN_BODY_LENGTH = 10;

export const reviewSchema = z.object({
  id: z.number(),
  author_name: z.string(),
  rating: z.number(),
  title: z.string(),
  body: z.string(),
  pros: z.array(z.string()),
  cons: z.array(z.string()),
  recommend: z.boolean().nullable(),
  is_verified_purchase: z.boolean(),
  helpful_count: z.number(),
  admin_reply: z.string(),
  admin_replied_at: z.string().nullable(),
  created_at: z.string(),
});
export type Review = z.infer<typeof reviewSchema>;

export const ownReviewSchema = reviewSchema.extend({
  status: moderationStatusSchema,
  status_label: z.string(),
  rejection_reason: z.string(),
});
export type OwnReview = z.infer<typeof ownReviewSchema>;

export const ratingSummarySchema = z.object({
  average: z.number(),
  count: z.number(),
  distribution: z.record(z.string(), z.number()),
  recommend_percent: z.number().nullable(),
});
export type RatingSummary = z.infer<typeof ratingSummarySchema>;

export const myReviewSchema = z.object({
  review: ownReviewSchema.nullable(),
  voted_ids: z.array(z.number()),
  has_purchased: z.boolean(),
});

const points = z.array(z.string().trim().min(1).max(80)).max(MAX_POINTS);

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, "امتیاز را انتخاب کنید.").max(5),
  title: z.string().trim().max(100, "عنوان بلندتر از ۱۰۰ نویسه است."),
  body: z
    .string()
    .trim()
    .max(2000, "متن بلندتر از ۲۰۰۰ نویسه است.")
    .refine((value) => value === "" || value.length >= MIN_BODY_LENGTH, `متن دیدگاه باید دست‌کم ${MIN_BODY_LENGTH} نویسه باشد.`),
  pros: points,
  cons: points,
  recommend: z.boolean().nullable(),
});
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
