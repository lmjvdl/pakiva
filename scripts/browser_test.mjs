/**
 * Real-browser end-to-end check (needs Google Chrome and `npm i puppeteer-core` next to this file).
 * Usage: node scripts/browser_test.mjs http://localhost:8080
 * Expects the backend to run with OTP_FAKE_MODE=true (test-only login) and demo data (seed_demo).
 */import puppeteer from "puppeteer-core";

const base = process.argv[2];
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--no-sandbox"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : "  [" + detail + "]"}`);
};

async function newPage(width = 1280) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900 });
  page.on("console", (m) => m.type() === "error" && problems.push(m.text().slice(0, 140)));
  page.on("pageerror", (e) => problems.push("pageerror " + String(e).slice(0, 140)));
  return page;
}

// ---- home has NO category drawer; products page has it
const home = await newPage();
await home.goto(base, { waitUntil: "networkidle0" });
check("home: no right-side category drawer", (await home.$("aside")) === null);
check("home: category tiles still shown", (await home.$$eval('a[href^="/category/"]', (a) => a.length)) > 0);
check("header has a Products link", (await home.$('header a[href="/products"]')) !== null);
check("footer links to /products", (await home.$('footer a[href="/products"]')) !== null);

const products = await newPage();
await products.goto(`${base}/products`, { waitUntil: "networkidle0" });
check("/products: category drawer present (desktop)", (await products.$("aside")) !== null);
check("/products: product cards rendered", (await products.$$eval('a[href^="/product/"]', (a) => a.length)) >= 8);
check("/products: filters panel", (await products.evaluate(() => document.body.innerText.includes("فقط کالاهای موجود"))));
const before = await products.$$eval('a[href^="/product/"]', (a) => a.length);
await (await products.$('a[href="/products?ordering=final_price"]'))?.click();
await sleep(1500);
check("/products: sort link changes the URL", products.url().includes("ordering=final_price"), products.url());
console.log("   cards:", before);

// ---- login with Enter + fake OTP
const login = await newPage();
await login.goto(`${base}/login`, { waitUntil: "networkidle0" });
check("login: mobile field autofocused", await login.evaluate(() => document.activeElement?.id === "mobile"));
await login.keyboard.type("09127771234");
await login.keyboard.press("Enter");
await login.waitForSelector("#code", { timeout: 8000 });
check("login: Enter moved to the code step", true);
check("login: fake code pre-filled", (await login.$eval("#code", (i) => i.value)) === "12345");
check("login: test-mode hint shown", await login.evaluate(() => document.body.innerText.includes("حالت آزمایشی")));
await login.keyboard.press("Enter");
await login.waitForFunction(() => location.pathname === "/profile", { timeout: 10000 }).catch(() => {});
check("login: second Enter completes the flow -> /profile", login.url().endsWith("/profile"), login.url());

// ---- cart: + on one line must not touch the others or reorder
const cart = await newPage();
for (const slug of ["demo-53", "demo-46", "demo-45"]) {
  await cart.goto(`${base}/product/${slug}`, { waitUntil: "networkidle0" });
  const add = await cart.evaluateHandle(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("افزودن به سبد")));
  await add.asElement()?.click();
  await sleep(1000);
}
await cart.goto(`${base}/cart`, { waitUntil: "networkidle0" });
await sleep(1000);
const read = () =>
  cart.evaluate(() => [...document.querySelectorAll("main li")].map((li) => `${li.querySelector("a.line-clamp-2")?.textContent}|${li.querySelector("span.w-6")?.textContent}`));
const first = await read();
await (await cart.$$('main li button[aria-label="+"]'))[0].click();
await sleep(1500);
const after = await read();
check("cart: 3 lines present", first.length === 3);
check("cart: + on line 1 only changes line 1 and keeps the order", after[0]?.split("|")[0] === first[0]?.split("|")[0] && after[0]?.endsWith("۲") && after[1] === first[1] && after[2] === first[2], JSON.stringify(after));

const csp = problems.filter((p) => p.includes("Content Security Policy"));
console.log(`console CSP violations: ${csp.length}; other errors: ${problems.length - csp.length}`);
if (problems.length) console.log(problems.slice(0, 4).join("\n"));
console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
await browser.close();
