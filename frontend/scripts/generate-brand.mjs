import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const out = "public/brand";
const logo = await readFile(`${out}/logo.svg`);
await mkdir("public/icons", { recursive: true });

const squares = [
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["public/icons/apple-touch-icon.png", 180],
  ["public/icons/favicon-32.png", 32],
  ["public/icons/favicon-16.png", 16],
  [`${out}/logo-256.png`, 256],
  [`${out}/logo-1024.png`, 1024],
];
for (const [path, size] of squares) {
  await sharp(logo).resize(size, size).png().toFile(path);
}

// Open Graph (1200x630) and Twitter (1200x600): logo centered on a brand gradient.
const og = (h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${h}">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#042f2e"/></linearGradient></defs>
<rect width="1200" height="${h}" fill="url(#b)"/></svg>`);
for (const [name, h] of [["og-image", 630], ["twitter-image", 600]]) {
  const mark = await sharp(logo).resize(300, 300).png().toBuffer();
  await sharp(og(h)).composite([{ input: mark, gravity: "center" }]).png().toFile(`${out}/${name}.png`);
}
await writeFile("public/favicon.svg", logo);
console.log("brand assets generated");
