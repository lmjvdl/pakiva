import { z } from "zod";

import { moderationStatusSchema } from "@/features/community/schemas";

export const MIN_COMMENT_LENGTH = 3;
export const MAX_COMMENT_LENGTH = 1500;

export const replySchema = z.object({
  id: z.number(),
  author_name: z.string(),
  body: z.string(),
  is_staff: z.boolean(),
  created_at: z.string(),
});
export type CommentReply = z.infer<typeof replySchema>;

export const commentSchema = replySchema.extend({ replies: z.array(replySchema) });
export type ArticleComment = z.infer<typeof commentSchema>;

export const ownCommentSchema = replySchema.extend({
  status: moderationStatusSchema,
  status_label: z.string(),
  rejection_reason: z.string(),
  parent: z.number().nullable(),
});

export const commentFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(MIN_COMMENT_LENGTH, `دیدگاه باید دست‌کم ${MIN_COMMENT_LENGTH} نویسه باشد.`)
    .max(MAX_COMMENT_LENGTH, `دیدگاه حداکثر ${MAX_COMMENT_LENGTH} نویسه است.`),
});
