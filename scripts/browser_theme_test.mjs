import puppeteer from "puppeteer-core";

const base = process.argv[2];
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
let pass = 0, total = 0;
const check = (name, ok, detail = "") => { total++; if (ok) pass++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  [" + detail + "]"}`); };
const isDark = (page) => page.evaluate(() => document.documentElement.classList.contains("dark"));

async function visit(scheme) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
  await page.goto(base, { waitUntil: "networkidle0" });
  return page;
}

// first visit follows the OS
check("OS dark -> site dark on first visit", await isDark(await visit("dark")));
const lightPage = await visit("light");
check("OS light -> site light on first visit", !(await isDark(lightPage)));

// live OS change while following system
await lightPage.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
await new Promise((r) => setTimeout(r, 400));
check("OS flips to dark while on 'system' -> site follows live", await isDark(lightPage));

// explicit override persists across reloads and beats the OS
const page = await visit("dark");
await page.click('button[aria-label="تغییر تم"]');
await (await page.$('button[role="menuitemradio"]:nth-of-type(2)')).click();
check("choosing 'light' on a dark OS turns the site light", !(await isDark(page)));
await page.reload({ waitUntil: "networkidle0" });
check("explicit choice survives a reload (no flash: applied before paint)", !(await isDark(page)));
await page.click('button[aria-label="تغییر تم"]');
await (await page.$('button[role="menuitemradio"]:nth-of-type(1)')).click();
check("choosing 'system' returns to the OS theme (dark)", await isDark(page));
check("saved preference cleared", (await page.evaluate(() => localStorage.getItem("theme"))) === null);
console.log(`${pass}/${total} checks passed`);
await browser.close();
