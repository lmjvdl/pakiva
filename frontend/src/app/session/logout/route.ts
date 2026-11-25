import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/features/auth/lib/session";

/** Clear auth cookies and return to the home page. */
export async function POST(request: Request): Promise<NextResponse> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  return NextResponse.redirect(new URL("/", request.url), 303);
}
