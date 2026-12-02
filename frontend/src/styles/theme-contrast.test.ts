import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Guards WCAG contrast of the semantic color tokens in both themes (parses src/styles/theme.css). */

const css = readFileSync(`${process.cwd()}/src/styles/theme.css`, "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const end = css.indexOf("\n}", start);
  const vars: Record<string, string> = {};
  for (const match of css.slice(start, end).matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[match[1] as string] = (match[2] as string).trim();
  return vars;
}

const root = block(":root");
const dark = { ...root, ...block(".dark") };

function resolve(value: string, vars: Record<string, string>): string {
  return value.replace(/var\(--([\w-]+)\)/g, (_, name: string) => resolve(vars[name] ?? "", vars));
}

function oklchToRgb(value: string): [number, number, number] {
  const [l = 0, c = 0, h = 0] = (value.match(/oklch\(([^/)]+)/)?.[1] ?? "").trim().split(/\s+/).map(Number);
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  return lin.map((v) => Math.min(1, Math.max(0, v))) as [number, number, number];
}

const luminance = ([r, g, b]: [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(vars: Record<string, string>, fg: string, bg: string): number {
  const l1 = luminance(oklchToRgb(resolve(vars[fg] ?? "", vars)));
  const l2 = luminance(oklchToRgb(resolve(vars[bg] ?? "", vars)));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const pairs: [string, string, number][] = [
  ["fg", "surface", 7],
  ["fg", "surface-raised", 7],
  ["fg-muted", "surface", 4.5],
  ["fg-muted", "surface-raised", 4.5],
  ["fg-muted", "surface-sunken", 4.5],
  ["primary-ink", "surface", 4.5],
  ["primary-ink", "surface-raised", 4.5],
  ["primary-fg", "primary", 4.5],
  ["accent-fg", "accent", 4.5],
  ["danger", "surface-raised", 4.5],
];

describe.each([["light", root], ["dark", dark]] as const)("%s theme contrast", (_name, vars) => {
  it.each(pairs)("%s on %s is at least %d:1", (fg, bg, min) => {
    expect(contrast(vars, fg, bg)).toBeGreaterThanOrEqual(min);
  });
});

describe("dark theme is not near-black", () => {
  it("keeps the base surface comfortably above pure dark", () => {
    const lightness = Number(resolve(dark.surface ?? "", dark).match(/oklch\(([\d.]+)/)?.[1]);
    expect(lightness).toBeGreaterThanOrEqual(0.25);
    expect(lightness).toBeLessThanOrEqual(0.35);
  });
});
