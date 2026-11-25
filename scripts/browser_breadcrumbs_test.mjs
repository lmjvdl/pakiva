import puppeteer from "puppeteer-core";

const base = process.argv[2];
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, total = 0;
const check = (name, ok, detail = "") => { total++; if (ok) pass++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  [" + detail + "]"}`); };

const trail = (page) => page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="مسیر صفحه"]');
  return nav ? [...nav.querySelectorAll("li")].map((li) => li.textContent.trim()).join(" › ") : null;
});
const ld = (page) => page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].filter((s) => s.textContent.includes("BreadcrumbList")).length);

// ---- customer pages (logged in through the fake-OTP flow)
const customerCtx = await browser.createBrowserContext();
const page = await customerCtx.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${base}/login`, { waitUntil: "networkidle0" });
await page.keyboard.type("09127775555");
await page.keyboard.press("Enter");
await page.waitForSelector("#code", { timeout: 8000 });
await page.keyboard.press("Enter");
await page.waitForFunction(() => location.pathname === "/profile", { timeout: 10000 });

const pages = [
  ["/products", "خانه › محصولات", true], ["/categories", "خانه › دسته‌بندی", true], ["/amazing", "خانه › شگفت‌انگیز", true],
  ["/category/cat-18", "خانه › دسته‌بندی › بسته‌بندی", true], ["/brand/b1", "خانه › محصولات › ", true],
  ["/product/demo-53", "خانه › دسته‌بندی ›", true], ["/articles", "خانه › مقالات", true], ["/search?search=a", "خانه › جستجو", false],
  ["/cart", "خانه › سبد خرید", false], ["/checkout", "خانه › سبد خرید › تسویه حساب", false],
  ["/profile", "خانه › پروفایل من", false], ["/orders", "خانه › پروفایل من › سفارش‌های من", false],
  ["/tickets", "خانه › پروفایل من › تیکت‌های من", false], ["/tickets/new", "خانه › پروفایل من › تیکت‌های من › ثبت تیکت جدید", false],
];
for (const [path, expected, indexable] of pages) {
  await page.goto(base + path, { waitUntil: "networkidle0" });
  const t = await trail(page);
  check(`${path}: breadcrumb "${t}"`, t !== null && t.startsWith(expected), String(t));
  check(`${path}: BreadcrumbList JSON-LD ${indexable ? "present" : "absent"}`, (await ld(page) > 0) === indexable);
}
await page.goto(`${base}/login`, { waitUntil: "networkidle0" });

// ---- login page (logged out) + admin pages
const anonCtx = await browser.createBrowserContext();
const anon = await anonCtx.newPage();
await anon.setViewport({ width: 390, height: 800 });
await anon.goto(`${base}/login`, { waitUntil: "networkidle0" });
check("/login (mobile width): breadcrumb", (await trail(anon))?.includes("ورود") ?? false, String(await trail(anon)));

const adminCtx = await browser.createBrowserContext();
const admin = await adminCtx.newPage();
await admin.setViewport({ width: 1280, height: 900 });
await admin.goto(`${base}/admin/login`, { waitUntil: "networkidle0" });
await admin.type("#username", "javad");
await admin.type("#password", "1234");
await admin.keyboard.press("Enter");
await admin.waitForFunction(() => location.pathname === "/admin", { timeout: 10000 });
check("admin dashboard: no breadcrumb", (await trail(admin)) === null);
for (const [path, expected] of [
  ["/admin/products", "پنل مدیریت › کاتالوگ › محصولات"], ["/admin/products/new", "پنل مدیریت › کاتالوگ › محصولات › جدید"],
  ["/admin/orders", "پنل مدیریت › فروش › سفارش‌ها"], ["/admin/reports/sales", "پنل مدیریت › گزارش‌ها › فروش و سود"],
  ["/admin/settings/payment", "پنل مدیریت › تنظیمات › درگاه‌های پرداخت"], ["/admin/marketplaces", "پنل مدیریت › مارکت‌پلیس‌ها › ترب، اسنپ و ..."],
]) {
  await admin.goto(base + path, { waitUntil: "domcontentloaded" });
  await sleep(2000);
  check(`${path}: admin breadcrumb`, (await trail(admin)) === expected, String(await trail(admin)));
}
console.log(`${pass}/${total} checks passed`);
await browser.close();
