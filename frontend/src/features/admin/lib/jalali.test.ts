import { describe, expect, it } from "vitest";

import { jalaliParts, presetRange, startOfJalaliMonth, toIso } from "./jalali";

describe("jalali helpers", () => {
  it("converts Gregorian to Jalali parts", () => {
    expect(jalaliParts(new Date(2024, 2, 20))).toEqual({ year: 1403, month: 1, day: 1 });
    expect(jalaliParts(new Date(2024, 3, 5))).toEqual({ year: 1403, month: 1, day: 17 });
  });
  it("finds the start of the Jalali month and year", () => {
    expect(toIso(startOfJalaliMonth(new Date(2024, 3, 5)))).toBe("2024-03-20");
    expect(presetRange("year", new Date(2024, 3, 5)).start).toBe("2024-03-20");
  });
  it("computes last Jalali month", () => {
    expect(presetRange("lastMonth", new Date(2024, 4, 25))).toEqual({ start: "2024-04-20", end: "2024-05-20" });
  });
});
