import { publicEnv } from "@/lib/env/public";

/** Resolve a backend media path or URL to an absolute URL. */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const origin = publicEnv.NEXT_PUBLIC_MEDIA_URL.replace(/\/$/, "");
  return path.startsWith("/") ? `${origin}${path}` : `${origin}/media/${path}`;
}
