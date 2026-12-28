import { NextResponse, type NextRequest } from "next/server";

import {
  ADMIN_COOKIES, CUSTOMER_COOKIES, refreshTokens, sessionCookieOptions, type SessionCookies,
} from "@/features/auth/lib/session";
import { findUrlChange, isTrackedPath, loadUrlChanges } from "@/features/seo/lib/url-changes";
import { buildCsp, originOf } from "@/lib/csp";
import { parseTorobClid, TOROB_CLID_COOKIE, torobClidCookieOptions } from "@/features/tracking/lib/torob-clid";
import { serverEnv } from "@/lib/env/server";

/** 301 for renamed products/categories/brands/articles, 410 for deleted ones; null to render normally. */
async function urlChangeResponse(request: NextRequest, nonceHeaders: Headers): Promise<NextResponse | null> {
  const { pathname, search } = request.nextUrl;
  if (!isTrackedPath(pathname)) return null;
  const change = findUrlChange(await loadUrlChanges(serverEnv.API_INTERNAL_URL), pathname);
  if (!change) return null;
  if (change.kind === "redirect") return NextResponse.redirect(new URL(encodeURI(change.to) + search, request.url), 301);
  return NextResponse.rewrite(new URL("/gone", request.url), { status: 410, request: { headers: nonceHeaders } });
}

/**
 * Runs before every page render:
 * 1. silently renews an expired access token (cookie gone) from the refresh cookie;
 * 2. issues a per-request CSP nonce (Next.js applies it to its own scripts);
 * 3. answers 301/410 for old product, category, brand and article URLs;
 * 4. remembers the Torob click id (`?torob_clid=`) for seven days so a later order can be attributed to Torob.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const names: SessionCookies = request.nextUrl.pathname.startsWith("/admin") ? ADMIN_COOKIES : CUSTOMER_COOKIES;
  const refresh = request.cookies.get(names.refresh)?.value;
  const needsRefresh = !request.cookies.get(names.access) && Boolean(refresh);
  const tokens = needsRefresh && refresh ? await refreshTokens(refresh) : null;
  if (tokens) {
    request.cookies.set(names.access, tokens.access);
    request.cookies.set(names.refresh, tokens.refresh);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    apiOrigin: originOf(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"),
    mediaOrigin: originOf(process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://localhost:8000"),
    upgradeInsecure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https:"),
    analytics: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = (await urlChangeResponse(request, requestHeaders)) ?? NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  const clid = parseTorobClid(request.nextUrl.searchParams.get(TOROB_CLID_COOKIE));
  if (clid) response.cookies.set(TOROB_CLID_COOKIE, clid, torobClidCookieOptions((process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https:")));
  if (tokens) {
    const options = sessionCookieOptions();
    response.cookies.set(names.access, tokens.access, options.access);
    response.cookies.set(names.refresh, tokens.refresh, options.refresh);
  } else if (needsRefresh) {
    response.cookies.delete(names.refresh);
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|brand|icons|og/|favicon|session|admin-session|bff|bff-admin|.*\\..*).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
    },
  ],
};
