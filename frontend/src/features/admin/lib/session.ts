import "server-only";
import { cookies } from "next/headers";

export const ADMIN_ACCESS_COOKIE = "admin_access";
export const ADMIN_REFRESH_COOKIE = "admin_refresh";

export async function getAdminToken(): Promise<string | undefined> {
  return (await cookies()).get(ADMIN_ACCESS_COOKIE)?.value;
}
