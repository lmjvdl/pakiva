import { describe, expect, it } from "vitest";

import { compactPageItems, pageItems } from "./pagination";

describe("pageItems", () => {
  it("lists every page when there is nothing to skip", () => {
    expect(pageItems(2, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it("shows the first three and last three pages with a gap between them", () => {
    expect(pageItems(1, 20)).toEqual([1, 2, 3, "gap", 18, 19, 20]);
    expect(pageItems(20, 20)).toEqual([1, 2, 3, "gap", 18, 19, 20]);
  });
  it("keeps the current page and its neighbours visible in the middle", () => {
    expect(pageItems(10, 20)).toEqual([1, 2, 3, "gap", 9, 10, 11, "gap", 18, 19, 20]);
  });
  it("shows the page itself instead of a gap that hides only one page", () => {
    expect(pageItems(6, 20)).toEqual([1, 2, 3, 4, 5, 6, 7, "gap", 18, 19, 20]);
  });
});

describe("compactPageItems", () => {
  it("never needs more than seven cells and always includes the current and last page", () => {
    for (let total = 1; total <= 40; total += 1) {
      for (let page = 1; page <= total; page += 1) {
        const items = compactPageItems(page, total);
        expect(items.length).toBeLessThanOrEqual(7);
        expect(items).toContain(page);
        expect(items).toContain(total);
      }
    }
  });
});
