import { describe, expect, it } from "vitest";

import { formatToman, tomanToRial } from "./format";

describe("formatToman", () => {
  it("uses Persian digits and the Toman unit, never Rial", () => {
    expect(formatToman(1250000)).toContain("تومان");
    expect(formatToman(1250000)).not.toContain("ریال");
    expect(formatToman(1250000)).toMatch(/[۰-۹]/);
  });
});

describe("tomanToRial", () => {
  it("converts for structured data that must be in ISO 4217 IRR", () => {
    expect(tomanToRial(125_000)).toBe(1_250_000);
  });
});
