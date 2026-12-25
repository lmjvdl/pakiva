import "server-only";
import { cache } from "react";

import { isStaff } from "@/features/admin/lib/permissions";
import { getAdminToken } from "@/features/admin/lib/session";
import { userSchema, type User } from "@/features/auth/schemas";
import { ApiError, apiGet } from "@/lib/api/server";

/** The signed-in staff member, or null when nobody is signed in or the account no longer has any access to the panel. */
export const getCurrentStaff = cache(async (): Promise<User | null> => {
  const token = await getAdminToken();
  if (!token) return null;
  const user = await apiGet("/accounts/me/", userSchema, { token, revalidate: false }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  });
  return user && isStaff(user) ? user : null;
});
