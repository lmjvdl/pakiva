import "server-only";

import { mediaUrl } from "@/lib/media";
import { absoluteUrl } from "@/lib/seo";

import { ogCard, type OgCard } from "./cards";
import { composeOgImage, type OgFrame } from "./compose";

const FETCH_TIMEOUT_MS = 8_000;
const CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

/** Framed picture as a response; a missing or broken picture redirects to the static fallback card, never to an error. */
export async function ogImageResponse(loadPicture: () => Promise<string | null | undefined>, frame: OgFrame, fallback: OgCard): Promise<Response> {
  try {
    const url = mediaUrl(await loadPicture());
    if (!url) return Response.redirect(absoluteUrl(ogCard(fallback)));
    const source = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), cache: "no-store" });
    if (!source.ok) return Response.redirect(absoluteUrl(ogCard(fallback)));
    const image = await composeOgImage(frame, await source.arrayBuffer());
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg", "Cache-Control": CACHE_CONTROL } });
  } catch {
    return Response.redirect(absoluteUrl(ogCard(fallback)));
  }
}
