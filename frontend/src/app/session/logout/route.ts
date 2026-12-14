import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ACCESS_COOKIE, REFRESH_COOKIE, revokeRefreshToken } from "@/features/auth/lib/session";
import { publicEnv } from "@/lib/env/public";

/** Revoke the refresh token, clear auth cookies and return to the home page. */
export async function POST(): Promise<NextResponse> {
  const jar = await cookies();
  await revokeRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  return NextResponse.redirect(new URL("/", publicEnv.NEXT_PUBLIC_SITE_URL), 303);
}
