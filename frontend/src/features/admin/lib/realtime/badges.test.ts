import { Package } from "lucide-react";
import { describe, expect, it } from "vitest";

import { groupBadge, itemBadge } from "./badges";
import { ZERO_COUNTS } from "./events";

describe("itemBadge", () => {
  it("reads the count tied to the item's own href", () => {
    const counts = { ...ZERO_COUNTS, pending_reviews: 3 };
    expect(itemBadge({ href: "/admin/reviews", label: "x" }, counts)).toBe(3);
  });

  it("is zero for an href with no live counter", () => {
    expect(itemBadge({ href: "/admin/brands", label: "x" }, ZERO_COUNTS)).toBe(0);
  });
});

describe("groupBadge", () => {
  it("sums every child item's badge for an accordion group", () => {
    const counts = { ...ZERO_COUNTS, pending_reviews: 2, pending_questions: 1 };
    const group = { label: "تعامل با مشتریان", icon: Package, items: [{ href: "/admin/reviews", label: "a" }, { href: "/admin/questions", label: "b" }, { href: "/admin/comments", label: "c" }] };
    expect(groupBadge(group, counts)).toBe(3);
  });

  it("adds the group's own href count for a direct-link group", () => {
    const counts = { ...ZERO_COUNTS, orders_to_process: 5 };
    const group = { label: "فروش", icon: Package, href: "/admin/orders" };
    expect(groupBadge(group, counts)).toBe(5);
  });
});

describe("low stock badge", () => {
  it("shows the live low-stock count on the warehouse stock item and sums it into the group", () => {
    const counts = { ...ZERO_COUNTS, low_stock: 4 };
    expect(itemBadge({ href: "/admin/inventory/stock", label: "موجودی کالاها" }, counts)).toBe(4);
    const group = { label: "انبار", icon: Package, items: [{ href: "/admin/inventory/stock", label: "a" }, { href: "/admin/inventory/movements", label: "b" }] };
    expect(groupBadge(group, counts)).toBe(4);
  });
});
