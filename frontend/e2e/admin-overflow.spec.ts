import { expect, test, type Page } from "@playwright/test";

/*
 * Every admin screen must fit its viewport: no sideways page scroll, nothing cut off at the edge.
 * Runs against a built app (E2E_PORT) whose API (E2E_API) is a seeded backend with a superuser; skipped without E2E_API.
 */

test.skip(!process.env.E2E_API, "needs E2E_API (a seeded backend)");

const API = process.env.E2E_API ?? "";
const APP = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "small-phone", width: 360, height: 740 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1280, height: 720 },
] as const;

const PAGES = [
  "/admin", "/admin/products", "/admin/products/new", "/admin/inventory/counter", "/admin/inventory/stock", "/admin/inventory/movements", "/admin/orders", "/admin/users", "/admin/categories",
  "/admin/brands", "/admin/tickets", "/admin/settings/sms", "/admin/settings/payment", "/admin/settings/shipping", "/admin/marketing/discount-codes", "/admin/treasury/cheques",
  "/admin/products/{product}", "/admin/accounting/entries", "/admin/accounting/trial-balance", "/admin/installments/contracts", "/admin/reports/sales", "/admin/banners", "/admin/articles", "/admin/errors",
];

const token = (): string => process.env.E2E_ADMIN_TOKEN ?? "";

async function login(page: Page): Promise<void> {
  await page.context().addCookies([{ name: "admin_access", value: token(), url: APP }]);
}

async function firstProductId(page: Page): Promise<string> {
  const response = await page.request.get(`${API}/admin/catalog/products/?page_size=1`, { headers: { Authorization: `Bearer ${token()}` } });
  const body = (await response.json()) as { results?: { id: number }[]; data?: { results?: { id: number }[] } | { id: number }[] | null };
  const list = body.results ?? (Array.isArray(body.data) ? body.data : body.data?.results) ?? [];
  return String(list[0]?.id ?? 1);
}

/** Elements that stick out of the viewport and are not inside their own horizontal scroller. */
function findEdgeOffenders(): string[] {
  const limit = document.documentElement.clientWidth;
  const offenders: string[] = [];
  const inScroller = (element: Element): boolean => {
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      const { overflowX } = getComputedStyle(node);
      if (overflowX === "auto" || overflowX === "scroll" || overflowX === "hidden" || overflowX === "clip") return true;
    }
    return false;
  };
  for (const element of document.body.querySelectorAll("*")) {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || style.position === "fixed") continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if ((rect.right > limit + 1 || rect.left < -1) && !inScroller(element)) {
      offenders.push(`${element.tagName.toLowerCase()}.${String(element.className).slice(0, 60)} [${Math.round(rect.left)}..${Math.round(rect.right)}] of ${limit}`);
      if (offenders.length >= 4) break;
    }
  }
  return offenders;
}

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });
    for (const path of PAGES) {
      test(`${path.replace("{product}", "[id]")} fits`, async ({ page }) => {
        await login(page);
        await page.goto(path.includes("{product}") ? path.replace("{product}", await firstProductId(page)) : path, { waitUntil: "load" });
        await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);
        const scrollable = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect.soft(scrollable, "page scrolls sideways").toBeLessThanOrEqual(1);
        expect(await page.evaluate(findEdgeOffenders)).toEqual([]);
      });
    }
  });
}
