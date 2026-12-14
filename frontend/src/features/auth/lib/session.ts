import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

import { messageEnvelopeSchema } from "@/lib/api/envelope";
import { serverEnv } from "@/lib/env/server";

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

export interface TokenPair {
  access: string;
  refresh: string;
}

const tokenDataSchema = z.object({ access: z.string(), refresh: z.string().optional() });

export interface CookieOptionsSet {
  access: { httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; maxAge: number };
  refresh: { httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; maxAge: number };
}

/** httpOnly cookie options for the token pair. */
export function sessionCookieOptions(): CookieOptionsSet {
  // Secure cookies only when the site itself is served over HTTPS (so plain-HTTP local runs still work).
  const secure = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https:");
  const base = { httpOnly: true, secure, sameSite: "lax", path: "/" } as const;
  return {
    access: { ...base, maxAge: serverEnv.ACCESS_COOKIE_MAX_AGE },
    refresh: { ...base, maxAge: serverEnv.REFRESH_COOKIE_MAX_AGE },
  };
}

/** Cookie names for a session scope (customer storefront vs admin panel). */
export interface SessionCookies {
  access: string;
  refresh: string;
}

export const CUSTOMER_COOKIES: SessionCookies = { access: ACCESS_COOKIE, refresh: REFRESH_COOKIE };
export const ADMIN_COOKIES: SessionCookies = { access: "admin_access", refresh: "admin_refresh" };

export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

/** Exchange a refresh token for a new pair; null when it is no longer valid. */
export async function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
  const response = await fetch(`${serverEnv.API_INTERNAL_URL}/accounts/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const envelope = messageEnvelopeSchema.parse(await response.json());
  const data = tokenDataSchema.safeParse(envelope.data);
  if (!envelope.success || !data.success) return null;
  return { access: data.data.access, refresh: data.data.refresh ?? refreshToken };
}

/** Revoke a refresh token on the backend (logout); failures are ignored because the cookies are cleared anyway. */
export async function revokeRefreshToken(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  try {
    await fetch(`${serverEnv.API_INTERNAL_URL}/accounts/token/logout/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
  } catch {
    // Network failure: the token still expires on its own; the user is logged out locally either way.
  }
}
