import { z } from "zod";

import { adminSend } from "@/features/admin/lib/api";
import { publicEnv } from "@/lib/env/public";

const ticketSchema = z.object({ ticket: z.string().min(1) });

/** Exchange the admin's session for a short-lived, single-use WebSocket ticket (a native WebSocket
 * cannot carry the Authorization header the normal API uses). */
export async function fetchRealtimeTicket(): Promise<string | null> {
  const result = await adminSend("POST", "realtime/ticket/");
  if (!result.ok) return null;
  const parsed = ticketSchema.safeParse(result.data);
  return parsed.success ? parsed.data.ticket : null;
}

/** Same origin as the site, over ws/wss, pointed at the admin events stream nginx proxies to backend-ws. */
export function realtimeSocketUrl(ticket: string): string {
  const site = new URL(publicEnv.NEXT_PUBLIC_SITE_URL);
  const protocol = site.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${site.host}/ws/admin/events/?ticket=${encodeURIComponent(ticket)}`;
}
