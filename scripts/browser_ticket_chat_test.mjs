/** Real-browser test of the ticket chat page. Usage: node scripts/browser_ticket_chat_test.mjs http://localhost:8080 /tmp/chat.png (needs OTP_FAKE_MODE=true and the admin user). */
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const base = process.argv[2];
const out = process.argv[3];
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, total = 0;
const check = (name, ok, detail = "") => { total++; if (ok) pass++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  [" + detail + "]"}`); };

const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 1280, height: 900 });
const problems = [];
page.on("pageerror", (e) => problems.push(String(e).slice(0, 120)));

// login via the fake OTP flow
await page.goto(`${base}/login`, { waitUntil: "networkidle0" });
await page.keyboard.type("09128880001");
await page.keyboard.press("Enter");
await page.waitForSelector("#code");
await page.keyboard.press("Enter");
await page.waitForFunction(() => location.pathname === "/profile", { timeout: 10000 });

// create a ticket (with a real PNG attachment) through the BFF so the page has content
const created = await page.evaluate(async () => {
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.set("department", "1"); form.set("priority", "high"); form.set("subject", "سفارش من هنوز نرسیده است"); form.set("body", "سلام، سفارش من سه روز پیش ثبت شد ولی هنوز کد رهگیری ندارم.");
  form.append("attachments", new File([png], "receipt.png", { type: "image/png" }));
  const r = await fetch("/bff/support/tickets/", { method: "POST", body: form });
  return (await r.json()).data?.number;
});
console.log("ticket:", created);
await page.goto(`${base}/tickets/${created}`, { waitUntil: "networkidle0" });

check("chat container present", (await page.$('[role="log"]')) !== null);
check("first message bubble rendered", await page.evaluate(() => document.body.innerText.includes("سه روز پیش ثبت شد")));
check("image attachment thumbnail loads", await page.evaluate(async () => { const img = document.querySelector('[role="log"] img'); if (!img) return false; await img.decode().catch(() => {}); return img.naturalWidth > 0; }));

// send with Enter, Shift+Enter makes a newline
await page.click("textarea");
await page.keyboard.type("یک خط");
await page.keyboard.down("Shift"); await page.keyboard.press("Enter"); await page.keyboard.up("Shift");
await page.keyboard.type("خط دوم");
const stillThere = await page.$eval("textarea", (t) => t.value.includes("\n"));
check("Shift+Enter inserts a newline (does not send)", stillThere);
await page.keyboard.press("Enter");
await sleep(1500);
check("Enter sent the message; bubble shown", await page.evaluate(() => document.querySelectorAll('[role="log"] li').length >= 2 && document.body.innerText.includes("خط دوم")));
check("composer cleared & focused", await page.evaluate(() => { const t = document.querySelector("textarea"); return t.value === "" && document.activeElement === t; }));
check("log scrolled to the newest message", await page.evaluate(() => { const l = document.querySelector('[role="log"]'); return l.scrollHeight - l.scrollTop - l.clientHeight < 40; }));

// staff reply arrives via polling (reply as admin through the API directly)
const adminCtx = await browser.createBrowserContext();
const admin = await adminCtx.newPage();
await admin.goto(`${base}/admin/login`, { waitUntil: "networkidle0" });
await admin.type("#username", "javad"); await admin.type("#password", "1234"); await admin.keyboard.press("Enter");
await admin.waitForFunction(() => location.pathname === "/admin", { timeout: 10000 });
const ticketId = await admin.evaluate(async (num) => { const r = await fetch(`/bff-admin/support/tickets/?search=${num}`); return (await r.json()).data.results[0].id; }, created);
await admin.evaluate(async (id) => { const f = new FormData(); f.set("body", "سلام، پیگیری کردیم؛ کد رهگیری تا امشب ارسال می‌شود."); await fetch(`/bff-admin/support/tickets/${id}/reply/`, { method: "POST", body: f }); }, ticketId);
await page.waitForFunction(() => document.body.innerText.includes("تا امشب ارسال می‌شود"), { timeout: 20000 }).catch(() => {});
check("staff reply appears live (polling) without reload", await page.evaluate(() => document.body.innerText.includes("تا امشب ارسال می‌شود")));

await page.screenshot({ path: out, fullPage: false });
await page.setViewport({ width: 390, height: 800 });
await sleep(500);
await page.screenshot({ path: out.replace(".png", "-mobile.png") });
check("no page errors", problems.length === 0, problems.join(" | "));
console.log(`${pass}/${total} checks passed`);
await browser.close();
