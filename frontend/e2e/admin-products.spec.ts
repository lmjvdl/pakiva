import { expect, test } from "@playwright/test";

test.skip(!process.env.E2E_API, "needs E2E_API (a seeded backend)");

const API = process.env.E2E_API ?? "";
const APP = `http://localhost:${process.env.E2E_PORT ?? 3100}`;

test("stock is edited in place with the arrow keys and lands in the stock ledger", async ({ page }) => {
  const token = process.env.E2E_ADMIN_TOKEN ?? "";
  await page.context().addCookies([{ name: "admin_access", value: token, url: APP }]);
  await page.goto("/admin/products?low=true");
  const badge = page.getByRole("button", { name: /^ویرایش موجودی / }).first();
  await badge.waitFor();
  const name = (await badge.getAttribute("aria-label")) ?? "";
  const before = Number((await badge.innerText()).replace(/[^\d۰-۹]/g, "").replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));

  await badge.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("status").filter({ hasText: "افزایش ۲ عدد" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name })).toContainText(String(before + 2).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d));

  const response = await page.request.get(`${API}/admin/inventory/movements/?ordering=-id&page_size=1`, { headers: { Authorization: `Bearer ${token}` } });
  const body = (await response.json()) as { results?: { delta: number; kind: string }[]; data?: { results?: { delta: number; kind: string }[] } };
  const latest = (body.results ?? body.data?.results ?? [])[0];
  expect(latest).toMatchObject({ delta: 2, kind: "adjustment" });
});
