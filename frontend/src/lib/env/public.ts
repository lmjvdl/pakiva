import { z } from "zod";

/** Optional string: an empty value (e.g. `FOO=` in .env) counts as "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SITE_NAME: z.string().min(1),
  NEXT_PUBLIC_API_URL: z.url(),
  NEXT_PUBLIC_MEDIA_URL: z.url(),
  // Must match the backend OTP_LENGTH
  NEXT_PUBLIC_OTP_LENGTH: z.preprocess((v) => (v === "" || v === undefined ? 5 : v), z.coerce.number().int().min(4).max(8)),
  // Footer / structured-data contact details (rendered only when set)
  NEXT_PUBLIC_CONTACT_PHONE: optional(z.string()),
  NEXT_PUBLIC_CONTACT_LANDLINE: optional(z.string()),
  NEXT_PUBLIC_CONTACT_PHONE_SECONDARY: optional(z.string()),
  NEXT_PUBLIC_CONTACT_EMAIL: optional(z.email()),
  NEXT_PUBLIC_CONTACT_ADDRESS: optional(z.string()),
  NEXT_PUBLIC_CONTACT_POSTAL_CODE: optional(z.string().regex(/^\d{10}$/)),
  NEXT_PUBLIC_SOCIAL_INSTAGRAM: optional(z.url()),
  NEXT_PUBLIC_SOCIAL_TELEGRAM: optional(z.url()),
  NEXT_PUBLIC_SOCIAL_WHATSAPP: optional(z.url()),
  NEXT_PUBLIC_SOCIAL_LINKEDIN: optional(z.url()),
  NEXT_PUBLIC_ENAMAD_URL: optional(z.url()),
  // Google Analytics 4 measurement ID (G-XXXXXXXXXX) and the Search Console HTML-tag verification token
  NEXT_PUBLIC_GA_MEASUREMENT_ID: optional(z.string().regex(/^G-[A-Z0-9]+$/)),
  NEXT_PUBLIC_GSC_VERIFICATION: optional(z.string().regex(/^[\w-]+$/)),
});

/** Browser-safe, validated environment (NEXT_PUBLIC_* only). */
export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_MEDIA_URL: process.env.NEXT_PUBLIC_MEDIA_URL,
  NEXT_PUBLIC_OTP_LENGTH: process.env.NEXT_PUBLIC_OTP_LENGTH,
  NEXT_PUBLIC_CONTACT_PHONE: process.env.NEXT_PUBLIC_CONTACT_PHONE,
  NEXT_PUBLIC_CONTACT_LANDLINE: process.env.NEXT_PUBLIC_CONTACT_LANDLINE,
  NEXT_PUBLIC_CONTACT_PHONE_SECONDARY: process.env.NEXT_PUBLIC_CONTACT_PHONE_SECONDARY,
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
  NEXT_PUBLIC_CONTACT_ADDRESS: process.env.NEXT_PUBLIC_CONTACT_ADDRESS,
  NEXT_PUBLIC_CONTACT_POSTAL_CODE: process.env.NEXT_PUBLIC_CONTACT_POSTAL_CODE,
  NEXT_PUBLIC_SOCIAL_INSTAGRAM: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
  NEXT_PUBLIC_SOCIAL_TELEGRAM: process.env.NEXT_PUBLIC_SOCIAL_TELEGRAM,
  NEXT_PUBLIC_SOCIAL_WHATSAPP: process.env.NEXT_PUBLIC_SOCIAL_WHATSAPP,
  NEXT_PUBLIC_SOCIAL_LINKEDIN: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN,
  NEXT_PUBLIC_ENAMAD_URL: process.env.NEXT_PUBLIC_ENAMAD_URL,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  NEXT_PUBLIC_GSC_VERIFICATION: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
});
