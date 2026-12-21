import { z } from "zod";

import { notify, requestJson } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/envelope";

const BASE = "/bff-admin";

export type Row = Record<string, unknown>;
export const rowSchema = z.record(z.string(), z.unknown());
const listSchema = z.union([
  z.object({ count: z.number(), results: z.array(rowSchema) }),
  z.array(rowSchema).transform((results) => ({ count: results.length, results })),
]);
export type ListData = { count: number; results: Row[] };

export const withQuery = (path: string, params: Record<string, string | undefined> = {}): string => {
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const text = query.toString();
  return text ? `${path}?${text}` : path;
};

export const adminList = (url: string): Promise<ApiResult<ListData>> =>
  requestJson({ method: "GET", path: `/${url}`, schema: listSchema, base: BASE });

export const adminGet = (path: string): Promise<ApiResult<Row>> =>
  requestJson({ method: "GET", path: `/${path}`, schema: rowSchema, base: BASE });

export const adminGetAny = <T extends z.ZodType>(path: string, schema: T): Promise<ApiResult<z.infer<T>>> =>
  requestJson({ method: "GET", path: `/${path}`, schema, base: BASE });

export const adminSend = (method: "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<ApiResult<Row>> =>
  requestJson({ method, path: `/${path}`, body, schema: z.union([rowSchema, z.null()]).transform((v) => v ?? {}), base: BASE });

/** Send and toast the backend message; resolves to the result. */
export async function adminAction(method: "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<ApiResult<Row>> {
  const result = await adminSend(method, path, body);
  notify(result);
  return result;
}

const hasFieldErrors = (errors: unknown): boolean => typeof errors === "object" && errors !== null && Object.keys(errors).length > 0;

/**
 * Send a form submission. Success messages are toasted; a failure that carries per-field errors is NOT toasted,
 * because the form shows each error under its own input and a generic banner on top would only repeat it.
 */
export async function adminSubmit(method: "POST" | "PATCH" | "PUT", path: string, body?: unknown): Promise<ApiResult<Row>> {
  const result = await adminSend(method, path, body);
  if (result.ok || !hasFieldErrors(result.errors)) notify(result);
  return result;
}

export const downloadUrl = (path: string, params: Record<string, string | undefined>): string =>
  `${BASE}/${withQuery(path, params)}`;
