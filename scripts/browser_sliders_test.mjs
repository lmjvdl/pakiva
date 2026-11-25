/** Real-browser test: home sliders auto-advance, pause on hover, respect reduced motion. Usage: node scripts/browser_sliders_test.mjs http://localhost:8080 */
import puppeteer from "puppeteer-core";

const base = process.argv[2];
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, total = 0;
const check = (name, ok, detail = "") => { total++; if (ok) pass++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  [" + detail + "]"}`); };

async function open(reduce) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  if (reduce) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(base, { waitUntil: "networkidle0" });
  return page;
}

// Carousels: the hero ([aria-roledescription]) and every shared <Slider> (.group/slider)
const SLIDER = '[aria-roledescription="carousel"], .group\\/slider';
const info = (page, i) =>
  page.evaluate(
    (i, sel) => {
      const el = [...document.querySelectorAll(sel)][i];
      const track = el.querySelector(".overflow-hidden > .flex") ?? el.querySelector(".flex");
      const viewport = track.parentElement;
      return {
        title: (el.closest("section")?.querySelector("h2")?.textContent ?? "hero").trim(),
        x: new DOMMatrix(getComputedStyle(track).transform).m41,
        scrollable: track.scrollWidth > viewport.clientWidth + 2,
      };
    },
    i,
    SLIDER,
  );
const bringIntoView = (page, i) => page.evaluate((i, sel) => [...document.querySelectorAll(sel)][i].scrollIntoView({ block: "center" }), i, SLIDER);

const page = await open(false);
const count = await page.evaluate((sel) => document.querySelectorAll(sel).length, SLIDER);
console.log("carousels on the home page:", count);
const wait = [6200, 5200, 4800, 6200, 6200];
for (let i = 0; i < count; i++) {
  await bringIntoView(page, i);
  await sleep(700);
  const before = await info(page, i);
  await sleep(wait[i] ?? 6200);
  const after = await info(page, i);
  if (!before.scrollable && i > 0) console.log(`SKIP  "${before.title}": everything fits, nothing to scroll`);
  else check(`slider "${before.title}" moves by itself`, Math.abs(after.x - before.x) > 1, `${before.x} -> ${after.x}`);
}

// pause on hover (use a scrollable slider)
let target = 0;
for (let i = count - 1; i >= 0; i--) { await bringIntoView(page, i); if ((await info(page, i)).scrollable) { target = i; break; } }
await bringIntoView(page, target);
await sleep(700);
const box = await page.evaluate((i, sel) => { const r = [...document.querySelectorAll(sel)][i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, target, SLIDER);
await page.mouse.move(box.x, box.y);
await sleep(500);
const h1 = (await info(page, target)).x;
await sleep(6500);
const h2 = (await info(page, target)).x;
check("hovering a slider pauses it", Math.abs(h1 - h2) < 1, `${h1} -> ${h2}`);
await page.mouse.move(2, 2);
await sleep(6500);
check("moving the mouse away resumes it", Math.abs((await info(page, target)).x - h2) > 1);

// reduced motion: nothing moves
const calm = await open(true);
await calm.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center" }), SLIDER);
const c1 = await info(calm, 0);
await sleep(7000);
check("prefers-reduced-motion: hero stays still", Math.abs(c1.x - (await info(calm, 0)).x) < 1);
console.log(`${pass}/${total} checks passed`);
await browser.close();
