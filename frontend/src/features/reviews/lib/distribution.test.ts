import { describe, expect, it } from "vitest";

import { distributionRows } from "./distribution";

describe("distributionRows", () => {
  it("lists 5 to 1 stars with percentages", () => {
    const rows = distributionRows({ count: 4, distribution: { "5": 2, "4": 1, "1": 1 } });
    expect(rows.map((r) => r.stars)).toEqual([5, 4, 3, 2, 1]);
    expect(rows.map((r) => r.percent)).toEqual([50, 25, 0, 0, 25]);
  });
  it("never divides by zero", () => {
    expect(distributionRows({ count: 0, distribution: {} }).every((r) => r.percent === 0 && r.count === 0)).toBe(true);
  });
});
