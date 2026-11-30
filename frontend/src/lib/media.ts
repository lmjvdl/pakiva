import { publicEnv } from "@/lib/env/public";

const MEDIA_PREFIX = "/media/";

/**
 * Resolve a backend media path or URL to a public absolute URL.
 * The backend may build absolute URLs from an internal Host (e.g. http://backend:8000 during SSR),
 * so any URL under /media/ is re-rooted onto the public media origin.
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const origin = publicEnv.NEXT_PUBLIC_MEDIA_URL.replace(/\/$/, "");
  if (/^https?:\/\//.test(path)) {
    const { pathname, search } = new URL(path);
    return pathname.startsWith(MEDIA_PREFIX) ? `${origin}${pathname}${search}` : path;
  }
  return path.startsWith("/") ? `${origin}${path}` : `${origin}${MEDIA_PREFIX}${path}`;
}
