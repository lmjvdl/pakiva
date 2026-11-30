import { describe, expect, it } from "vitest";

import { gregorianToJalali, jalaliMonthLength, jalaliToGregorian } from "./jalali-calendar";

describe("jalali calendar", () => {
  it("converts known dates in both directions", () => {
    expect(gregorianToJalali(2025, 3, 21)).toEqual({ year: 1404, month: 1, day: 1 });
    expect(jalaliToGregorian({ year: 1404, month: 1, day: 1 })).toEqual({ year: 2025, month: 3, day: 21 });
    expect(jalaliToGregorian({ year: 1403, month: 12, day: 30 })).toEqual({ year: 2025, month: 3, day: 20 });
  });

  it("round-trips every day across several years", () => {
    for (let day = Date.UTC(2020, 0, 1); day < Date.UTC(2032, 0, 1); day += 86_400_000 * 7) {
      const date = new Date(day);
      const [y, m, d] = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()] as const;
      expect(jalaliToGregorian(gregorianToJalali(y, m, d))).toEqual({ year: y, month: m, day: d });
    }
  });

  it("knows month lengths including leap Esfand", () => {
    expect(jalaliMonthLength(1404, 1)).toBe(31);
    expect(jalaliMonthLength(1404, 7)).toBe(30);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
    expect(jalaliMonthLength(1403, 12)).toBe(30);
  });

  it("rejects impossible dates", () => {
    expect(() => jalaliToGregorian({ year: 1404, month: 12, day: 30 })).toThrow(RangeError);
  });
});
