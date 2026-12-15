import { describe, expect, it } from "vitest";

import { numberToPersianWords, tomanInWords } from "@/features/documents/lib/number-words";

describe("numberToPersianWords", () => {
  it.each([
    [0, "صفر"],
    [7, "هفت"],
    [15, "پانزده"],
    [40, "چهل"],
    [101, "صد و یک"],
    [1000, "یک هزار"],
    [12_500, "دوازده هزار و پانصد"],
    [1_680_000, "یک میلیون و ششصد و هشتاد هزار"],
    [10_080_000, "ده میلیون و هشتاد هزار"],
    [2_000_000_001, "دو میلیارد و یک"],
  ])("%i", (value, words) => expect(numberToPersianWords(value)).toBe(words));

  it("rejects negatives and fractions", () => {
    expect(numberToPersianWords(-1)).toBe("");
    expect(numberToPersianWords(1.5)).toBe("");
  });

  it("adds the currency", () => expect(tomanInWords(5)).toBe("پنج تومان"));
});
