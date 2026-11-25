import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIES } from "@/features/auth/lib/session";

export async function POST(request: Request): Promise<NextResponse> {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIES.access);
  jar.delete(ADMIN_COOKIES.refresh);
  return NextResponse.redirect(new URL("/admin/login", request.url), 303);
}
