import { expect, test, type Page } from "@playwright/test";

import { DOCUMENTS, MUST_APPEAR, type DocumentName } from "./print-fixtures";

interface Paper {
  id: string;
  widthMm: number;
  heightMm: number | null;
  marginMm: number;
}

const PAPERS: Paper[] = [
  { id: "a3", widthMm: 297, heightMm: 420, marginMm: 14 },
  { id: "a4", widthMm: 210, heightMm: 297, marginMm: 10 },
  { id: "a5", widthMm: 148, heightMm: 210, marginMm: 8 },
  { id: "a6", widthMm: 105, heightMm: 148, marginMm: 6 },
  { id: "letter", widthMm: 215.9, heightMm: 279.4, marginMm: 10 },
  { id: "legal", widthMm: 215.9, heightMm: 355.6, marginMm: 10 },
  { id: "receipt80", widthMm: 80, heightMm: null, marginMm: 3 },
  { id: "receipt58", widthMm: 58, heightMm: null, marginMm: 2.5 },
];
const ROUTES: Record<DocumentName, string> = { "invoice-short": "/admin/print/order/1", "invoice-long": "/admin/print/order/2", "invoice-counter": "/admin/print/sale/3", contract: "/admin/print/contract/4" };
const PX_PER_MM = 96 / 25.4;
const PT_PER_MM = 72 / 25.4;
const OUT_DIR = process.env.PRINT_SHOTS ?? "";

async function open(page: Page, name: DocumentName, paper: string, orientation: string) {
  await page.context().addCookies([{ name: "admin_access", value: "e2e", url: page.url() === "about:blank" ? `http://localhost:${process.env.E2E_PORT ?? 3100}` : page.url() }]);
  await page.addInitScript(([id, direction]) => window.localStorage.setItem("print.paper", JSON.stringify({ paper: id, orientation: direction })), [paper, orientation]);
  const fixture = DOCUMENTS[name];
  await page.route(`**/bff-admin/${fixture.path}`, (route) => route.fulfill({ json: { success: true, message: "", data: fixture.data, errors: null } }));
  await page.goto(ROUTES[name]);
  await page.locator(".paper-sheet").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Every element must sit inside the sheet and no text may overflow its own box. Returns the offenders. */
function findOverflow(): string[] {
  const sheet = document.querySelector(".paper-sheet");
  if (!sheet) return ["no sheet"];
  const box = sheet.getBoundingClientRect();
  const offenders: string[] = [];
  const label = (element: Element) => `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 40)} "${(element.textContent ?? "").trim().slice(0, 30)}"`;
  for (const element of sheet.querySelectorAll("*")) {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if (rect.left < box.left - 0.75 || rect.right > box.right + 0.75) offenders.push(`outside sheet: ${label(element)} [${Math.round(rect.left - box.left)}..${Math.round(rect.right - box.left)} of ${Math.round(box.width)}]`);
    const html = element as HTMLElement;
    if (html.scrollWidth > html.clientWidth + 1 && getComputedStyle(html).display !== "inline" && html.clientWidth > 0) offenders.push(`content wider than box: ${label(element)}`);
  }
  // An amount must stay on one line: a wrapped number reads as a different number.
  for (const element of sheet.querySelectorAll("td, dd, dt")) {
    const digits = (element.textContent ?? "").trim();
    if (/^[\d۰-۹٬,،]{5,}$/.test(digits)) {
      const range = document.createRange();
      range.selectNodeContents(element);
      if (range.getClientRects().length > 1) offenders.push(`number wraps: "${digits}"`);
    }
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1 && getComputedStyle(document.querySelector(".paper-stage") as Element).overflowX === "visible") offenders.push("page scrolls sideways");
  return offenders;
}

/** The roll height is measured by a ResizeObserver; wait until it stops changing the injected @page rule. */
async function expectStablePageRule(page: Page) {
  const read = () => page.evaluate(() => [...document.querySelectorAll("style")].map((node) => node.textContent ?? "").find((text) => text.startsWith("@page")) ?? "");
  let previous = await read();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.waitForTimeout(100);
    const current = await read();
    if (current === previous && attempt > 1) return;
    previous = current;
  }
}

function pdfPageBoxes(pdf: Buffer): { count: number; boxes: [number, number][] } {
  const text = pdf.toString("latin1");
  const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m): [number, number] => [Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2])]);
  return { count: (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length, boxes };
}

for (const name of Object.keys(DOCUMENTS) as DocumentName[]) {
  for (const paper of PAPERS) {
    for (const orientation of paper.heightMm === null ? ["portrait"] : ["portrait", "landscape"]) {
      test(`${name} on ${paper.id} ${orientation}`, async ({ page }) => {
        await open(page, name, paper.id, orientation);
        const landscape = orientation === "landscape";
        const widthMm = landscape ? (paper.heightMm ?? paper.widthMm) : paper.widthMm;

        // On screen the sheet has the real paper width and nothing may spill out of it.
        const sheet = page.locator(".paper-sheet");
        const box = await sheet.boundingBox();
        expect(Math.abs((box?.width ?? 0) - widthMm * PX_PER_MM)).toBeLessThan(1.5);
        expect(await page.evaluate(findOverflow)).toEqual([]);
        const text = await sheet.innerText();
        for (const needle of MUST_APPEAR[name]) expect(text, `missing "${needle}"`).toContain(needle);

        // The printed layout is the sheet flowing at the printable width.
        await page.emulateMedia({ media: "print" });
        await page.setViewportSize({ width: Math.round((widthMm - paper.marginMm * 2) * PX_PER_MM), height: 900 });
        await expectStablePageRule(page);
        expect(await page.evaluate(findOverflow)).toEqual([]);

        const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        const { count, boxes } = pdfPageBoxes(pdf);
        expect(count).toBeGreaterThan(0);
        for (const [width, height] of boxes) {
          expect(Math.abs(width - widthMm * PT_PER_MM), "PDF width").toBeLessThan(1.5);
          if (paper.heightMm !== null) expect(Math.abs(height - (landscape ? paper.widthMm : paper.heightMm) * PT_PER_MM), "PDF height").toBeLessThan(1.5);
        }
        if (paper.heightMm === null) expect(count, "a roll prints as one continuous page").toBe(1);
        if (OUT_DIR) {
          await page.emulateMedia({ media: "screen" });
          await page.setViewportSize({ width: Math.round(widthMm * PX_PER_MM) + 40, height: 900 });
          await sheet.screenshot({ path: `${OUT_DIR}/${name}-${paper.id}-${orientation}.png` });
        }
      });
    }
  }
}

test("the toolbar remembers the chosen paper and orientation", async ({ page }) => {
  await open(page, "invoice-short", "a4", "portrait");
  await page.getByLabel("اندازه‌ی کاغذ", { exact: true }).selectOption("a5");
  await page.getByRole("button", { name: "افقی" }).click();
  await expect(page.locator(".paper-sheet")).toHaveAttribute("data-paper", "a5");
  await expect(page.locator(".paper-sheet")).toHaveAttribute("data-orientation", "landscape");
  expect(await page.evaluate(() => window.localStorage.getItem("print.paper"))).toBe('{"paper":"a5","orientation":"landscape"}');
  await page.getByLabel("اندازه‌ی کاغذ", { exact: true }).selectOption("receipt80");
  await expect(page.getByRole("group", { name: "جهت کاغذ" })).toHaveCount(0);
});
