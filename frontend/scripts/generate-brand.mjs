import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const out = "public/brand";
const logo = `${out}/logo.png`;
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

// Open Graph (1200x630) and Twitter (1200x600): logo centered on a plain light canvas.
const canvas = (h) => ({ create: { width: 1200, height: h, channels: 4, background: "#fafafa" } });
for (const [name, h] of [["og-image", 630], ["twitter-image", 600]]) {
  const mark = await sharp(logo).resize(420, 420).png().toBuffer();
  await sharp(canvas(h)).composite([{ input: mark, gravity: "center" }]).png().toFile(`${out}/${name}.png`);
}
console.log("brand assets generated");
