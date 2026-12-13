import { LifeBuoy, MessageSquare, Package, ShieldAlert, ShoppingBag, type LucideIcon } from "lucide-react";

import type { NotificationCategory } from "@/features/admin/lib/notifications/api";

export const CATEGORY_ICONS: Record<NotificationCategory, LucideIcon> = {
  orders: ShoppingBag,
  support: LifeBuoy,
  community: MessageSquare,
  inventory: Package,
  system: ShieldAlert,
};

/** Theme-token classes for the icon tile of each severity. */
export const SEVERITY_TILE: Record<string, string> = {
  info: "bg-primary-soft text-primary-ink",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
};
