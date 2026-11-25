import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  API_INTERNAL_URL: z.url(),
  REVALIDATE_SECONDS: z.coerce.number().int().positive(),
  PRODUCTS_PAGE_SIZE: z.coerce.number().int().positive().max(100),
  ACCESS_COOKIE_MAX_AGE: z.coerce.number().int().positive(),
  REFRESH_COOKIE_MAX_AGE: z.coerce.number().int().positive(),
});

/** Server-only validated environment. */
export const serverEnv = serverEnvSchema.parse({
  API_INTERNAL_URL: process.env.API_INTERNAL_URL,
  REVALIDATE_SECONDS: process.env.REVALIDATE_SECONDS,
  PRODUCTS_PAGE_SIZE: process.env.PRODUCTS_PAGE_SIZE,
  ACCESS_COOKIE_MAX_AGE: process.env.ACCESS_COOKIE_MAX_AGE,
  REFRESH_COOKIE_MAX_AGE: process.env.REFRESH_COOKIE_MAX_AGE,
});
