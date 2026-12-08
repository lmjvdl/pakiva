import { z } from "zod";

export const moderationStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type ModerationStatus = z.infer<typeof moderationStatusSchema>;

/** Envelope payload of a paginated public list. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({ count: z.number(), next: z.string().nullable(), previous: z.string().nullable(), results: z.array(item) });

export const voteResultSchema = z.object({ helpful_count: z.number(), helpful: z.boolean() });
