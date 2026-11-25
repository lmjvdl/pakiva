import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ADMIN_COOKIES, sessionCookieOptions } from "@/features/auth/lib/session";
import { envelopeSchema } from "@/lib/api/envelope";
import { clientIpHeaders } from "@/lib/api/client-ip";
import { serverEnv } from "@/lib/env/server";

const backendSchema = envelopeSchema(z.object({ access: z.string(), refresh: z.string(), user: z.unknown() }));

/** Superuser login: tokens go to httpOnly admin cookies and never reach the browser's JS. */
export async function POST(request: Request): Promise<NextResponse> {
  const upstream = await fetch(`${serverEnv.API_INTERNAL_URL}/admin/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...clientIpHeaders(request) },
    body: await request.text(),
    cache: "no-store",
  });
  const body = backendSchema.parse(await upstream.json());
  if (!upstream.ok || !body.success || !body.data) {
    return NextResponse.json({ ...body, data: null }, { status: upstream.status });
  }
  const jar = await cookies();
  const options = sessionCookieOptions();
  jar.set(ADMIN_COOKIES.access, body.data.access, options.access);
  jar.set(ADMIN_COOKIES.refresh, body.data.refresh, options.refresh);
  return NextResponse.json({ ...body, data: { user: body.data.user } });
}
