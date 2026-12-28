// Renders every Open Graph card (1200x630) into public/og with the installed Chrome, so Persian text is shaped correctly.
// Colors come from src/styles/theme.css, texts from og/cards.mjs, the layout from og/template.mjs. Usage: npm run og
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

import { ART_DIR, cards } from "./og/cards.mjs";
import { cardHtml, styles } from "./og/template.mjs";

const OUT = "public/og";
const FONTS = "src/assets/fonts/pelak";
const SIZE = { width: 1200, height: 630 };
const WORKERS = 4;

const dataUri = async (path, type) => `data:${type};base64,${(await readFile(path)).toString("base64")}`;

const fontFaces = await Promise.all(
  [["Medium", 500], ["Bold", 700], ["Black", 900]].map(
    async ([name, weight]) => `@font-face{font-family:Pelak;font-weight:${weight};src:url(${await dataUri(`${FONTS}/PelakFA-${name}.woff2`, "font/woff2")})}`,
  ),
);
const theme = (await readFile("src/styles/theme.css", "utf8")).match(/:root\s*{[\s\S]*?\n}/)[0];
const head = `<meta charset="utf-8"><style>${fontFaces.join("")}${theme}${styles}</style>`;

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/category`, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const queue = [...cards];

async function worker() {
  const page = await browser.newPage({ viewport: SIZE });
  for (let card = queue.shift(); card; card = queue.shift()) {
    const art = await Promise.all((card.art ?? []).map((name) => dataUri(`${ART_DIR}/${name}.webp`, "image/webp")));
    await page.setContent(`<!doctype html><html lang="fa" dir="rtl"><head>${head}</head><body>${await cardHtml(card, art, dataUri)}</body></html>`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode()));
      // Long titles shrink until they fit in three lines of the text column.
      const title = document.querySelector("h1");
      let size = parseFloat(getComputedStyle(title).fontSize);
      const tooBig = () => title.scrollWidth > title.clientWidth || title.offsetHeight > 250;
      while (tooBig() && size > 40) title.style.fontSize = `${(size -= 2)}px`;
    });
    const shot = await page.screenshot({ type: "png" });
    await writeFile(`${OUT}/${card.file}.jpg`, await sharp(shot).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer());
  }
}

await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();

const slugs = cards.filter((card) => card.file.startsWith("category/")).map((card) => card.file.slice("category/".length));
await writeFile("src/lib/og/category-cards.json", `${JSON.stringify(slugs, null, 2)}\n`);
console.log(`${cards.length} Open Graph cards generated`);
