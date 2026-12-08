import { z } from "zod";

import { moderationStatusSchema } from "@/features/community/schemas";

export const MIN_QUESTION_LENGTH = 8;
export const MAX_QUESTION_LENGTH = 500;
export const MIN_ANSWER_LENGTH = 3;
export const MAX_ANSWER_LENGTH = 1000;

export const answerSchema = z.object({
  id: z.number(),
  author_name: z.string(),
  body: z.string(),
  is_staff: z.boolean(),
  is_buyer: z.boolean(),
  helpful_count: z.number(),
  created_at: z.string(),
});
export type Answer = z.infer<typeof answerSchema>;

export const questionSchema = z.object({
  id: z.number(),
  author_name: z.string(),
  body: z.string(),
  created_at: z.string(),
  answers_total: z.number(),
  answers: z.array(answerSchema),
});
export type Question = z.infer<typeof questionSchema>;

export const ownQuestionSchema = questionSchema.extend({
  status: moderationStatusSchema,
  status_label: z.string(),
  rejection_reason: z.string(),
});

export const ownAnswerSchema = answerSchema.extend({ status: moderationStatusSchema, status_label: z.string() });

export const myQnaSchema = z.object({ questions: z.array(ownQuestionSchema), voted_ids: z.array(z.number()) });

export const questionFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(MIN_QUESTION_LENGTH, `پرسش باید دست‌کم ${MIN_QUESTION_LENGTH} نویسه باشد.`)
    .max(MAX_QUESTION_LENGTH, `پرسش حداکثر ${MAX_QUESTION_LENGTH} نویسه است.`),
});

export const answerFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(MIN_ANSWER_LENGTH, `پاسخ باید دست‌کم ${MIN_ANSWER_LENGTH} نویسه باشد.`)
    .max(MAX_ANSWER_LENGTH, `پاسخ حداکثر ${MAX_ANSWER_LENGTH} نویسه است.`),
});
export type BodyFormValues = z.infer<typeof questionFormSchema>;
