import "server-only";
import { z } from "zod";

import { envelopeSchema } from "@/lib/api/envelope";
import { PAGE_RENDER_HEADERS } from "@/lib/api/page-render";

const TTL_MS = 60_000;
const TRACKED_PATH = /^\/(product|category|brand|articles)\/[^/]+$/;

const urlChangesSchema = z.object({ redirects: z.record(z.string(), z.string()), gone: z.array(z.string()) });
const responseSchema = envelopeSchema(urlChangesSchema);

export interface UrlChanges {
  redirects: Map<string, string>;
  gone: Set<string>;
}

export type UrlChange = { kind: "redirect"; to: string } | { kind: "gone" };

let cached: { value: UrlChanges; expires: number } | null = null;
let inflight: Promise<UrlChanges | null> | null = null;

async function fetchUrlChanges(apiUrl: string): Promise<UrlChanges | null> {
  try {
    const response = await fetch(`${apiUrl}/seo/url-changes/`, { headers: PAGE_RENDER_HEADERS, cache: "no-store", signal: AbortSignal.timeout(2_000) });
    if (!response.ok) return null;
    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.data) return null;
    return { redirects: new Map(Object.entries(parsed.data.data.redirects)), gone: new Set(parsed.data.data.gone) };
  } catch {
    return null;
  }
}

const EMPTY: UrlChanges = { redirects: new Map(), gone: new Set() };

/**
 * Old-URL map, fetched at most once a minute. When the backend is unreachable the last good copy (or an empty
 * map) is kept for another minute, so page requests never wait on a failing backend twice in a row.
 */
export async function loadUrlChanges(apiUrl: string, now: number = Date.now()): Promise<UrlChanges> {
  if (cached && cached.expires > now) return cached.value;
  inflight ??= fetchUrlChanges(apiUrl).finally(() => {
    inflight = null;
  });
  const value = (await inflight) ?? cached?.value ?? EMPTY;
  cached = { value, expires: now + TTL_MS };
  return value;
}

/** Test hook: forget the cached map. */
export function resetUrlChangesCache(): void {
  cached = null;
  inflight = null;
}

function decodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/** Whether this path is a product/category/brand/article URL (the only ones with a slug history). */
export const isTrackedPath = (pathname: string): boolean => TRACKED_PATH.test(decodePath(pathname));

/** 301 target or 410 for an old public path; null when the path is current or unknown. */
export function findUrlChange(changes: UrlChanges, pathname: string): UrlChange | null {
  const path = decodePath(pathname).replace(/\/$/, "");
  const target = changes.redirects.get(path);
  if (target) return { kind: "redirect", to: target };
  return changes.gone.has(path) ? { kind: "gone" } : null;
}
