import { describe, expect, it } from "vitest";

import { columnsFor, findPaper, PAPER_SIZES, paperGeometry, pageRule, rollHeight } from "@/features/documents/lib/paper";

describe("paper geometry", () => {
  it("falls back to A4 for an unknown id", () => {
    expect(findPaper("nope").id).toBe("a4");
    expect(findPaper(null).id).toBe("a4");
  });

  it("swaps the sides in landscape but never for a roll", () => {
    const a5 = paperGeometry(findPaper("a5"), "landscape");
    expect([a5.widthMm, a5.heightMm]).toEqual([210, 148]);
    const roll = paperGeometry(findPaper("receipt80"), "landscape");
    expect([roll.widthMm, roll.heightMm, roll.orientation]).toEqual([80, null, "portrait"]);
  });

  it("stacks tables only when the printable width is narrow", () => {
    const stacked = Object.fromEntries(PAPER_SIZES.map((size) => [size.id, paperGeometry(size, "portrait").stacked]));
    expect(stacked).toMatchObject({ a4: false, a5: false, a3: false, letter: false, legal: false, a6: true, receipt80: true, receipt58: true });
    expect(paperGeometry(findPaper("a6"), "landscape").stacked).toBe(false);
  });

  it("limits facts columns to what the width allows", () => {
    expect(columnsFor(4, paperGeometry(findPaper("a4"), "portrait"))).toBe(4);
    expect(columnsFor(4, paperGeometry(findPaper("a5"), "portrait"))).toBe(2);
    expect(columnsFor(3, paperGeometry(findPaper("receipt58"), "portrait"))).toBe(1);
  });

  it("writes an exact @page rule", () => {
    expect(pageRule(paperGeometry(findPaper("a4"), "portrait"), 0)).toBe("@page { size: 210mm 297mm; margin: 10mm; }");
    expect(pageRule(paperGeometry(findPaper("a4"), "landscape"), 0)).toBe("@page { size: 297mm 210mm; margin: 10mm; }");
    expect(pageRule(paperGeometry(findPaper("receipt80"), "portrait"), 130)).toBe("@page { size: 80mm 130mm; margin: 3mm; }");
  });

  it("sizes a roll to its content", () => {
    expect(rollHeight(377, 3)).toBe(107);
  });
});
