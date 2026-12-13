import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIES } from "@/features/auth/lib/session";
import { publicEnv } from "@/lib/env/public";

export async function POST(): Promise<NextResponse> {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIES.access);
  jar.delete(ADMIN_COOKIES.refresh);
  return NextResponse.redirect(new URL("/admin/login", publicEnv.NEXT_PUBLIC_SITE_URL), 303);
}
