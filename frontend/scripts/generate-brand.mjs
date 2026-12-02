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

// PWA: maskable icon (logo inside the 80% safe zone on a solid canvas) and app-shortcut icons.
const maskableCanvas = { create: { width: 512, height: 512, channels: 4, background: "#fafafa" } };
const safeMark = await sharp(logo).resize(332, 332).png().toBuffer();
await sharp(maskableCanvas).composite([{ input: safeMark, gravity: "center" }]).png().toFile("public/icons/maskable-512.png");

const shortcutGlyphs = {
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h11l2-8H6.2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  amazing: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  orders: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
};
for (const [name, glyph] of Object.entries(shortcutGlyphs)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#fafafa"/><g transform="translate(4.8 4.8) scale(0.6)" fill="none" stroke="#8a6a00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(`public/icons/shortcut-${name}.png`);
}
