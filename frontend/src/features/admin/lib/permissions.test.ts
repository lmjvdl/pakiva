import { expect, it } from "vitest";

import { adminNavigation, pagePermission, visibleNavigation } from "./navigation";
import { accessCheck, isStaff } from "./permissions";

const seller = accessCheck({ is_superuser: false, permissions: ["catalog.product.view", "orders.order.view"] });

it("keeps only permitted pages in the menu and drops groups left empty", () => {
  expect(visibleNavigation(seller).map((group) => [group.label, group.items?.map((item) => item.label)])).toEqual([
    ["داشبورد", undefined], ["کاتالوگ", ["محصولات"]], ["فروش", ["سفارش‌ها"]],
  ]);
  expect(visibleNavigation(accessCheck({ is_superuser: true, permissions: [] }))).toEqual(adminNavigation);
});

it("asks every page but the dashboard for a permission, sub-pages included", () => {
  for (const group of adminNavigation) for (const item of group.items ?? [group]) if (item.href !== "/admin") expect(item.permission, item.href).toBeTruthy();
  expect(pagePermission("/admin/orders/12")).toBe("orders.order.view");
  expect(pagePermission("/admin/settings/sms-logs")).toBe("sms.log.view");
  expect(pagePermission("/admin")).toBeUndefined();
});

it("opens the panel to superusers and holders of a role only", () => {
  expect(isStaff({ is_superuser: false, permissions: [] })).toBe(false);
  expect(isStaff({ is_superuser: false, permissions: ["orders.order.view"] })).toBe(true);
});
