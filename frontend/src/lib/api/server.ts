import "server-only";
import { z } from "zod";

import { serverEnv } from "@/lib/env/server";
import { messageEnvelopeSchema } from "@/lib/api/envelope";
import { PAGE_RENDER_HEADERS } from "@/lib/api/page-render";

type Query = Record<string, string | number | undefined>;

interface GetOptions {
  query?: Query;
  revalidate?: number | false;
  tags?: string[];
  token?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(`${serverEnv.API_INTERNAL_URL.replace(/\/$/, "")}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/** Typed GET against the backend; validates the envelope and payload with zod. */
export async function apiGet<T extends z.ZodType>(
  path: string,
  schema: T,
  { query, revalidate = serverEnv.REVALIDATE_SECONDS, tags, token }: GetOptions = {},
): Promise<z.infer<T>> {
  const response = await fetch(buildUrl(path, query), {
    headers: { ...PAGE_RENDER_HEADERS, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    next: revalidate === false ? { tags } : { revalidate, tags },
  });
  const body = messageEnvelopeSchema.parse(await response.json());
  if (!response.ok || !body.success) throw new ApiError(body.message, response.status);
  return schema.parse(body.data);
}
