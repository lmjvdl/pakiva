import "server-only";
import { z } from "zod";

import { getAdminToken } from "@/features/admin/lib/session";
import type { SeenTours } from "@/features/onboarding/lib/seen-tours-context";
import { apiGet } from "@/lib/api/server";

/** Guided tours this staff member was already shown. A failure only means the browser's own memory decides. */
export async function getSeenTours(): Promise<SeenTours> {
  const token = await getAdminToken();
  if (!token) return {};
  return apiGet("/admin/tours/", z.record(z.string(), z.number()), { token, revalidate: false }).catch(() => ({}));
}
