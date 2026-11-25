import "server-only";
import { cookies } from "next/headers";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/features/auth/lib/session";

/** True when the browser holds a session (access or refresh cookie). */
export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  return Boolean(jar.get(ACCESS_COOKIE) ?? jar.get(REFRESH_COOKIE));
}
