import { describe, expect, it } from "vitest";

import { codeSchema, mobileSchema, toAsciiDigits } from "./index";

describe("auth schemas", () => {
  it("normalizes Persian and Arabic digits", () => {
    expect(toAsciiDigits("۰۹۱۲٣")).toBe("09123");
  });
  it("accepts Persian-digit mobiles and rejects bad ones", () => {
    expect(mobileSchema.parse("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(mobileSchema.safeParse("123").success).toBe(false);
  });
  it("validates code length", () => {
    expect(codeSchema.parse("۱۲۳۴۵")).toBe("12345");
    expect(codeSchema.safeParse("12").success).toBe(false);
  });
});
