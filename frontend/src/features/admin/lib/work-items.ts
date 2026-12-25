import { AlertTriangle, Clock, Images, Megaphone, MessageCircle, MessageSquareText, MessagesSquare, PackageX, ReceiptText, Truck, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Can } from "@/features/admin/lib/permissions";

export interface WorkItem {
  /** Live counter of `reports.selectors.live_counters` on the backend. */
  key: string;
  /** What is waiting, read after a number. */
  label: string;
  /** Name under an icon. */
  short: string;
  href: string;
  icon: LucideIcon;
  permission: string;
}

/** Everything that can wait for staff, most urgent first. */
const WORK_ITEMS: readonly WorkItem[] = [
  { key: "orders_to_process", label: "سفارش در انتظار پردازش", short: "سفارش‌ها", href: "/admin/orders?status=paid", icon: Truck, permission: "orders.order.view" },
  { key: "overdue_tickets", label: "تیکت خارج از مهلت پاسخ", short: "تیکت دیرشده", href: "/admin/tickets?overdue=true", icon: AlertTriangle, permission: "tickets.ticket.view" },
  { key: "open_tickets", label: "تیکت منتظر پاسخ", short: "تیکت‌ها", href: "/admin/tickets", icon: Clock, permission: "tickets.ticket.view" },
  { key: "cancellations_to_refund", label: "سفارش لغو‌شده در انتظار بازپرداخت", short: "بازپرداخت لغوی", href: "/admin/orders?refund=pending", icon: ReceiptText, permission: "orders.order.view" },
  { key: "pending_returns", label: "درخواست مرجوعی جدید", short: "مرجوعی‌ها", href: "/admin/returns?status=requested", icon: Undo2, permission: "returns.request.view" },
  { key: "returns_to_refund", label: "مرجوعی در انتظار بازپرداخت", short: "بازپرداخت مرجوعی", href: "/admin/returns?status=received", icon: ReceiptText, permission: "returns.request.view" },
  { key: "low_stock", label: "کالای کم‌موجود", short: "کم‌موجودی", href: "/admin/inventory/stock?status=low", icon: PackageX, permission: "inventory.stock.view" },
  { key: "pending_questions", label: "پرسش در انتظار بررسی", short: "پرسش‌ها", href: "/admin/questions", icon: MessagesSquare, permission: "qa.question.moderate" },
  { key: "pending_reviews", label: "دیدگاه در انتظار بررسی", short: "دیدگاه‌ها", href: "/admin/reviews", icon: MessageSquareText, permission: "reviews.review.moderate" },
  { key: "pending_buyer_photos", label: "تصویر خریدار در انتظار بررسی", short: "تصویر خریداران", href: "/admin/buyer-photos", icon: Images, permission: "buyerphotos.photo.moderate" },
  { key: "pending_comments", label: "دیدگاه مقاله در انتظار بررسی", short: "دیدگاه مقالات", href: "/admin/comments", icon: MessageCircle, permission: "comments.comment.moderate" },
  { key: "new_feedback", label: "پیام جدید انتقادات و پیشنهادات", short: "انتقادات", href: "/admin/feedback", icon: Megaphone, permission: "feedback.feedback.manage" },
];

export const visibleWorkItems = (can: Can): WorkItem[] => WORK_ITEMS.filter(({ permission }) => can(permission));
