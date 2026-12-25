import { z } from "zod";

import { adminGetAny, adminSend, withQuery } from "@/features/admin/lib/api";
import type { Can } from "@/features/admin/lib/permissions";

export const CATEGORIES = ["orders", "support", "community", "inventory", "system"] as const;
export type NotificationCategory = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  orders: "سفارش‌ها",
  support: "پشتیبانی",
  community: "تعامل با مشتریان",
  inventory: "موجودی",
  system: "سیستم",
};

/** Sections behind each category; one of them is enough for the category to concern a staff member. */
const CATEGORY_PERMISSIONS: Record<NotificationCategory, readonly string[]> = {
  orders: ["orders.order.view", "returns.request.view", "wallet.wallet.view"],
  support: ["tickets.ticket.view", "feedback.feedback.manage"],
  community: ["reviews.review.moderate", "buyerphotos.photo.moderate", "qa.question.moderate", "comments.comment.moderate", "feedback.feedback.manage"],
  inventory: ["inventory.stock.view"],
  system: ["errorlog.event.view", "auditlog.action.view"],
};

export const visibleCategories = (can: Can): NotificationCategory[] =>
  CATEGORIES.filter((category) => CATEGORY_PERMISSIONS[category].some(can));

export const SEVERITIES = ["info", "success", "warning", "danger"] as const;
export type NotificationSeverity = (typeof SEVERITIES)[number];

export const notificationSchema = z.object({
  id: z.number(),
  key: z.string(),
  category: z.string(),
  severity: z.string(),
  title: z.string(),
  message: z.string(),
  url: z.string(),
  created_at: z.string(),
  is_read: z.boolean(),
});
export type AppNotification = z.infer<typeof notificationSchema>;

const pageSchema = z.object({ count: z.number(), next: z.string().nullable(), results: z.array(notificationSchema) });
export const summarySchema = z.object({ unread: z.number(), by_category: z.record(z.string(), z.number()) });
export type NotificationSummary = z.infer<typeof summarySchema>;

const BASE = "notifications/";
export const PAGE_SIZE = 20;

export interface NotificationQuery {
  category: NotificationCategory | "";
  unreadOnly: boolean;
  page: number;
}

export const fetchNotifications = ({ category, unreadOnly, page }: NotificationQuery) =>
  adminGetAny(
    withQuery(BASE, { page: String(page), page_size: String(PAGE_SIZE), category, unread: unreadOnly ? "1" : undefined }),
    pageSchema,
  );

const send = async (path: string, body: unknown): Promise<NotificationSummary | null> => {
  const result = await adminSend("POST", `${BASE}${path}/`, body);
  if (!result.ok) return null;
  const parsed = summarySchema.safeParse(result.data);
  return parsed.success ? parsed.data : null;
};

export const markRead = (ids: number[]) => send("read", { ids });
export const markUnread = (ids: number[]) => send("unread", { ids });
export const markAllRead = (category: NotificationCategory | "") => send("read-all", { category });
