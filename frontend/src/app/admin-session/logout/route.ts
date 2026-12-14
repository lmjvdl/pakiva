import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIES, revokeRefreshToken } from "@/features/auth/lib/session";
import { publicEnv } from "@/lib/env/public";

/** Revoke the admin refresh token, clear admin cookies and return to the login page. */
export async function POST(): Promise<NextResponse> {
  const jar = await cookies();
  await revokeRefreshToken(jar.get(ADMIN_COOKIES.refresh)?.value);
  jar.delete(ADMIN_COOKIES.access);
  jar.delete(ADMIN_COOKIES.refresh);
  return NextResponse.redirect(new URL("/admin/login", publicEnv.NEXT_PUBLIC_SITE_URL), 303);
}
