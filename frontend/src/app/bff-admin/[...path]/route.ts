import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIES, refreshTokens, sessionCookieOptions } from "@/features/auth/lib/session";
import { tagsForAdminPath } from "@/features/admin/lib/revalidate-tags";
import { clientIpHeaders } from "@/lib/api/client-ip";
import { serverEnv } from "@/lib/env/server";

async function forward(request: NextRequest, path: string, token: string | undefined, body: ArrayBuffer | undefined) {
  const headers: Record<string, string> = {};
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  if (token) headers.Authorization = `Bearer ${token}`;
  Object.assign(headers, clientIpHeaders(request));
  return fetch(`${serverEnv.API_INTERNAL_URL}/admin/${path}${request.nextUrl.search}`, {
    method: request.method,
    headers,
    body,
    cache: "no-store",
  });
}

/** Authenticated proxy to the backend admin API (admin cookies only; the backend enforces permissions). */
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  const segments = (await context.params).path;
  if (segments.some((segment) => segment === ".." || segment === "")) {
    return NextResponse.json({ success: false, message: "", data: null, errors: null }, { status: 404 });
  }
  const path = `${segments.join("/")}/`;
  const jar = await cookies();
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  let access = jar.get(ADMIN_COOKIES.access)?.value;
  let renewed: { access: string; refresh: string } | null = null;

  const renew = async () => {
    const refresh = jar.get(ADMIN_COOKIES.refresh)?.value;
    renewed = refresh ? await refreshTokens(refresh) : null;
    access = renewed?.access;
  };

  if (!access) await renew();
  let upstream = await forward(request, path, access, body);
  if (upstream.status === 401 && !renewed) {
    await renew();
    if (renewed) upstream = await forward(request, path, access, body);
  }

  if (upstream.ok && request.method !== "GET") {
    for (const tag of tagsForAdminPath(path)) revalidateTag(tag, { expire: 0 });
  }

  const headers = new Headers();
  for (const name of ["content-type", "content-disposition", "x-content-type-options", "content-security-policy", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = new NextResponse(await upstream.arrayBuffer(), { status: upstream.status, headers });
  const tokens = renewed as { access: string; refresh: string } | null;
  if (tokens) {
    const options = sessionCookieOptions();
    response.cookies.set(ADMIN_COOKIES.access, tokens.access, options.access);
    response.cookies.set(ADMIN_COOKIES.refresh, tokens.refresh, options.refresh);
  }
  return response;
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
