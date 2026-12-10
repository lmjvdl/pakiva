import { describe, expect, it } from "vitest";

import { normalizeNumeric, stepNumeric } from "./numeric";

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

describe("stepNumeric", () => {
  it("steps and clamps", () => {
    expect(stepNumeric("5", 1, { step: 1 })).toBe("6");
    expect(stepNumeric("0", -1, { step: 1 })).toBe("0");
    expect(stepNumeric("", 1, { step: 1 })).toBe("1");
    expect(stepNumeric("9", 1, { step: 5, max: 10 })).toBe("10");
    expect(stepNumeric("0.1", 1, { step: 0.2 })).toBe("0.3");
  });
});
