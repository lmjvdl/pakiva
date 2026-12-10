import type { NavGroup, NavItem } from "@/features/admin/lib/navigation";
import {
  EVENT_HREF,
  isLiveEventKey,
  type LiveCounts,
} from "@/features/admin/lib/realtime/events";

const hrefToCount = (href: string, counts: LiveCounts): number => {
  const key = (Object.keys(EVENT_HREF) as (keyof typeof EVENT_HREF)[]).find(
    (candidate) => EVENT_HREF[candidate] === href,
  );
  return key && isLiveEventKey(key) ? counts[key] : 0;
};

/** Badge for one sidebar leaf: the live count tied to its own href. */
export const itemBadge = (item: NavItem, counts: LiveCounts): number =>
  hrefToCount(item.href, counts);

/** Badge for a group row: its own href's count, plus every child item's (e.g. "فروش" sums orders). */
export const groupBadge = (group: NavGroup, counts: LiveCounts): number => {
  const own = group.href ? hrefToCount(group.href, counts) : 0;
  const children = (group.items ?? []).reduce(
    (sum, item) => sum + itemBadge(item, counts),
    0,
  );
  return own + children;
};
