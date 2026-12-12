import type { SoundName } from "@/features/admin/lib/realtime/sound";

/** One live counter key per `apps.common.realtime.EVENT_DEFS` entry on the backend. */
export const LIVE_EVENT_KEYS = [
  "orders_to_process",
  "open_tickets",
  "pending_reviews",
  "pending_buyer_photos",
  "pending_questions",
  "pending_comments",
  "new_feedback",
  "low_stock",
  "pending_returns",
] as const;
export type LiveEventKey = (typeof LIVE_EVENT_KEYS)[number];

export type LiveCounts = Record<LiveEventKey, number>;

export const ZERO_COUNTS: LiveCounts = {
  orders_to_process: 0,
  open_tickets: 0,
  pending_reviews: 0,
  pending_buyer_photos: 0,
  pending_questions: 0,
  pending_comments: 0,
  new_feedback: 0,
  low_stock: 0,
  pending_returns: 0,
};

/** The sidebar nav href whose badge this event key should bump. */
export const EVENT_HREF: Record<LiveEventKey, string> = {
  orders_to_process: "/admin/orders",
  open_tickets: "/admin/tickets",
  pending_reviews: "/admin/reviews",
  pending_buyer_photos: "/admin/buyer-photos",
  pending_questions: "/admin/questions",
  pending_comments: "/admin/comments",
  new_feedback: "/admin/feedback",
  low_stock: "/admin/inventory/stock",
  pending_returns: "/admin/returns",
};

export interface LiveEvent {
  id: string;
  key: LiveEventKey;
  title: string;
  message: string;
  url: string;
  sound: SoundName;
}

export function isLiveEventKey(value: unknown): value is LiveEventKey {
  return (
    typeof value === "string" &&
    (LIVE_EVENT_KEYS as readonly string[]).includes(value)
  );
}
