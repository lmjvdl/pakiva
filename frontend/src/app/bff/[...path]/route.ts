import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  refreshTokens,
  sessionCookieOptions,
} from "@/features/auth/lib/session";
import { clientIpHeaders } from "@/lib/api/client-ip";
import { serverEnv } from "@/lib/env/server";

/** Backend path prefixes the browser may reach through this authenticated proxy. */
const ALLOWED_PREFIXES = [
  "cart/", "accounts/addresses", "accounts/me", "shop/", "support/", "reviews/", "qa/", "comments/", "surveys/", "feedback/", "returns/", "buyer-photos/",
];
const PUBLIC_PATHS = ["cart/guest-preview/"];

async function forward(request: NextRequest, path: string, token: string | undefined, body: ArrayBuffer | undefined) {
  const contentType = request.headers.get("content-type") ?? "application/json";
  const url = `${serverEnv.API_INTERNAL_URL}/${path}${request.nextUrl.search}`;
  return fetch(url, {
    method: request.method,
    headers: { "Content-Type": contentType, ...clientIpHeaders(request), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body,
    cache: "no-store",
  });
}

async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  const path = `${(await context.params).path.join("/")}/`;
  if (path.includes("..") || !ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return NextResponse.json({ success: false, message: "", data: null, errors: null }, { status: 404 });
  }
  const jar = await cookies();
  const body = ["GET", "DELETE", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  let access = jar.get(ACCESS_COOKIE)?.value;
  let renewed: { access: string; refresh: string } | null = null;

  const renew = async () => {
    const refresh = jar.get(REFRESH_COOKIE)?.value;
    renewed = refresh ? await refreshTokens(refresh) : null;
    access = renewed?.access;
  };

  if (!access && !PUBLIC_PATHS.includes(path)) await renew();
  let upstream = await forward(request, path, access, body);
  if (upstream.status === 401 && !renewed && !PUBLIC_PATHS.includes(path)) {
    await renew();
    if (renewed) upstream = await forward(request, path, access, body);
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  for (const name of ["content-type", "content-disposition", "x-content-type-options", "content-security-policy", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = new NextResponse(await upstream.arrayBuffer(), { status: upstream.status, headers });
  const tokens = renewed as { access: string; refresh: string } | null;
  if (tokens) {
    const options = sessionCookieOptions();
    response.cookies.set(ACCESS_COOKIE, tokens.access, options.access);
    response.cookies.set(REFRESH_COOKIE, tokens.refresh, options.refresh);
  }
  return response;
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
