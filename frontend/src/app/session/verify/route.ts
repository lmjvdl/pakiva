import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookieOptions } from "@/features/auth/lib/session";
import { envelopeSchema } from "@/lib/api/envelope";
import { clientIpHeaders } from "@/lib/api/client-ip";
import { serverEnv } from "@/lib/env/server";

const backendSchema = envelopeSchema(z.object({ access: z.string(), refresh: z.string(), user: z.unknown() }));

/** Exchange an OTP for tokens and store them in httpOnly cookies (tokens never reach JS). */
export async function POST(request: Request): Promise<NextResponse> {
  const upstream = await fetch(`${serverEnv.API_INTERNAL_URL}/accounts/otp/verify/`, {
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
  jar.set(ACCESS_COOKIE, body.data.access, options.access);
  jar.set(REFRESH_COOKIE, body.data.refresh, options.refresh);
  return NextResponse.json({ ...body, data: { user: body.data.user } });
}
