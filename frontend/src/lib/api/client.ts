import type { z } from "zod";
import { toast } from "sonner";

import { messageEnvelopeSchema, type ApiResult } from "@/lib/api/envelope";
import { publicEnv } from "@/lib/env/public";
import { strings } from "@/lib/strings";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

interface RequestOptions<T extends z.ZodType> {
  method: Method;
  path: string;
  schema: T;
  body?: unknown;
  /** Defaults to the same-origin authenticated proxy. Use the backend URL for public endpoints. */
  base?: string;
}

/** Browser request returning the backend envelope as a typed result (never throws on HTTP errors). */
export async function requestJson<T extends z.ZodType>({
  method,
  path,
  schema,
  body,
  base = "/bff",
}: RequestOptions<T>): Promise<ApiResult<z.infer<T>>> {
  try {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
      // Same-origin only: cookies go to our BFF; direct calls to the API origin must not send credentials
      // (a wildcard CORS response is rejected by browsers when credentials are included).
      credentials: "same-origin",
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
    const envelope = messageEnvelopeSchema.parse(await response.json());
    if (!response.ok || !envelope.success) {
      return { ok: false, message: envelope.message, errors: envelope.errors, status: response.status };
    }
    return { ok: true, message: envelope.message, data: schema.parse(envelope.data) };
  } catch {
    // Network failure or a non-API response (e.g. a proxy error page): never leave the user with a silent button.
    return { ok: false, message: strings.networkError, errors: null, status: 0 };
  }
}

/** POST JSON to the backend directly (public endpoints) or to a same-origin route (`base = ""`). */
export const postJson = <T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
  base: string = publicEnv.NEXT_PUBLIC_API_URL,
) => requestJson({ method: "POST", path, body, schema, base });

/** Show the backend-provided message as a toast. */
export function notify(result: ApiResult<unknown>): void {
  if (result.message) (result.ok ? toast.success : toast.error)(result.message);
}
