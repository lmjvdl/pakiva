import { z } from "zod";

/** Build the schema of the backend response envelope for a given data schema. */
export const envelopeSchema = <T extends z.ZodType>(
  data: T,
): z.ZodObject<{
  success: z.ZodBoolean;
  message: z.ZodString;
  data: z.ZodNullable<T>;
  errors: z.ZodNullable<z.ZodUnknown>;
}> =>
  z.object({
    success: z.boolean(),
    message: z.string(),
    data: data.nullable(),
    errors: z.unknown().nullable(),
  });

export const messageEnvelopeSchema = envelopeSchema(z.unknown());

export type ApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; message: string; errors: unknown; status: number };
