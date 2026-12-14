import { describe, expect, it } from "vitest";

import { buildAdminCrumbs } from "./breadcrumbs";

const labels = (path: string) => buildAdminCrumbs(path).map((c) => c.label);

describe("buildAdminCrumbs", () => {
  it("has no trail on the dashboard", () => expect(buildAdminCrumbs("/admin")).toEqual([]));
  it("shows root › group › section for list pages (current page is not a link)", () => {
    expect(labels("/admin/products")).toEqual(["پنل مدیریت", "کاتالوگ", "محصولات"]);
    expect(buildAdminCrumbs("/admin/products").at(-1)?.href).toBeUndefined();
  });
  it("links the section and adds new/edit/details for sub-pages", () => {
    expect(labels("/admin/products/new")).toEqual(["پنل مدیریت", "کاتالوگ", "محصولات", "جدید"]);
    expect(buildAdminCrumbs("/admin/products/12").at(-2)).toEqual({ label: "محصولات", href: "/admin/products" });
    expect(labels("/admin/products/12").at(-1)).toBe("ویرایش");
    expect(labels("/admin/orders/5").at(-1)).toBe("جزئیات");
    expect(labels("/admin/tickets/9").at(-1)).toBe("جزئیات");
  });
  it("resolves report and settings pages by their navigation entry", () => {
    expect(labels("/admin/reports/sales")).toEqual(["پنل مدیریت", "گزارش‌ها", "فروش و سود"]);
    expect(labels("/admin/settings/sms-templates")).toEqual(["پنل مدیریت", "تنظیمات", "قالب‌های پیامک"]);
    expect(labels("/admin/marketplace-logs/feed")).toEqual(["پنل مدیریت", "مارکت‌پلیس‌ها", "لاگ دریافت فید"]);
  });
  it("resolves the warehouse pages and the stocktake count sheet", () => {
    expect(labels("/admin/accounting/entries")).toEqual(["پنل مدیریت", "حسابداری", "اسناد حسابداری"]);
    expect(labels("/admin/inventory/stock")).toEqual(["پنل مدیریت", "انبار", "موجودی کالاها"]);
    expect(labels("/admin/inventory/movements")).toEqual(["پنل مدیریت", "انبار", "تاریخچه حرکات"]);
    expect(labels("/admin/inventory/stocktakes/4")).toEqual(["پنل مدیریت", "انبار", "انبارگردانی", "جزئیات"]);
  });
});
