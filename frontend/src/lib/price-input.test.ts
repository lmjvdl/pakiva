import { describe, expect, it } from "vitest";

import { caretForDigits, digitsBefore, groupDigits, toDigits } from "./price-input";

describe("price input helpers", () => {
  it("normalizes Persian and Arabic digits and strips other characters", () => {
    expect(toDigits("۱۲۳,۴۵۶")).toBe("123456");
    expect(toDigits("٣٢١ abc")).toBe("321");
    expect(toDigits("")).toBe("");
  });

  it("groups digits in threes", () => {
    expect(groupDigits("")).toBe("");
    expect(groupDigits("12")).toBe("12");
    expect(groupDigits("1234")).toBe("1,234");
    expect(groupDigits("1250000")).toBe("1,250,000");
    expect(groupDigits("123456789")).toBe("123,456,789");
  });

  it("keeps the caret after the same digit when separators move", () => {
    expect(digitsBefore("1,2", 3)).toBe(2);
    expect(caretForDigits("1,234", 2)).toBe(3);
    expect(caretForDigits("1,234", 0)).toBe(0);
    expect(caretForDigits("1,234", 4)).toBe(5);
  });
});
