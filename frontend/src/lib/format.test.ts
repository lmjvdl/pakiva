import { describe, expect, it } from "vitest";

import { formatRial } from "./format";

describe("formatRial", () => {
  it("uses Persian digits and the Rial unit", () => {
    expect(formatRial(1250000)).toContain("ریال");
    expect(formatRial(1250000)).toMatch(/[۰-۹]/);
  });
});
