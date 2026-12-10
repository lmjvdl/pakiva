import { describe, expect, it } from "vitest";

import { reportConfigs } from "./reports";

describe("report configs", () => {
  it("shows the in-store share on the sales and profit report", () => {
    const keys = reportConfigs.sales?.summary.map((item) => item.key) ?? [];
    expect(keys).toEqual(expect.arrayContaining(["revenue", "profit", "store_revenue", "store_profit"]));
  });

  it("names the sales count so it is clear in-store sales are included", () => {
    expect(reportConfigs.products?.summary.find((item) => item.key === "orders")?.label).toContain("حضوری");
  });
});
