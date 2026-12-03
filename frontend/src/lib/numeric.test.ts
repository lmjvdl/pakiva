import { describe, expect, it } from "vitest";

import { normalizeNumeric } from "./numeric";

describe("normalizeNumeric", () => {
  it("converts Persian and Arabic digits", () => {
    expect(normalizeNumeric("۱۲۳٤٥")).toBe("12345");
  });
  it("converts the Arabic decimal mark and drops separators", () => {
    expect(normalizeNumeric("۱٬۲۵۰٫۵")).toBe("1250.5");
  });
  it("keeps a negative sign", () => {
    expect(normalizeNumeric("−۴٫۲")).toBe("-4.2");
  });
});
