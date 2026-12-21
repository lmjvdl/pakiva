import { z } from "zod";

import { moderationStatusSchema } from "@/features/community/schemas";

export const MAX_BUYER_PHOTOS = 4;
export const MAX_CAPTION_LENGTH = 200;

export const buyerPhotoSchema = z.object({
  id: z.number(),
  image: z.string(),
  caption: z.string(),
  author_name: z.string(),
  created_at: z.string(),
});
export type BuyerPhoto = z.infer<typeof buyerPhotoSchema>;

export const ownSubmissionSchema = z.object({
  id: z.number(),
  status: moderationStatusSchema,
  status_label: z.string(),
  rejection_reason: z.string(),
  created_at: z.string(),
  photos: z.array(z.object({ id: z.number(), image: z.string(), caption: z.string() })),
});
export type OwnSubmission = z.infer<typeof ownSubmissionSchema>;

export const myBuyerPhotosSchema = z.object({
  submissions: z.array(ownSubmissionSchema),
  remaining: z.number(),
  has_purchased: z.boolean(),
});

export const uploadFormSchema = z.object({
  items: z
    .array(z.object({ file: z.instanceof(File), preview: z.string(), caption: z.string().max(MAX_CAPTION_LENGTH) }))
    .min(1)
    .max(MAX_BUYER_PHOTOS),
});
export type UploadFormValues = z.infer<typeof uploadFormSchema>;
