import { describe, expect, it } from "vitest";

import { activeFilters, applyChanges, clearAll, isFilterKey, toggleValue } from "./facet-params";

const facets = {
  price: { min: 0, max: 100 },
  brands: [{ id: 1, name: "سامسونگ", slug: "samsung", icon: null, count: 2 }],
  colors: [{ id: 4, name: "مشکی", hex_code: "", count: 1 }],
  attributes: [
    { slug: "net", name: "شبکه", kind: "choice" as const, unit: "", options: [{ value: "5G", count: 1 }] },
    { slug: "size", name: "اندازه", kind: "number" as const, unit: "اینچ", range: { min: 5, max: 7 } },
    { slug: "nfc", name: "NFC", kind: "boolean" as const, unit: "", count: 1 },
  ],
};

describe("facet params", () => {
  it("adds and removes one value of a list filter", () => {
    expect(toggleValue({}, "brand", "a")).toEqual({ brand: "a" });
    expect(toggleValue({ brand: "a,b" }, "brand", "a")).toEqual({ brand: "b" });
    expect(applyChanges({ brand: "a", page: "2" }, { brand: "", page: null })).toEqual({});
  });

  it("names every chosen filter and can drop each one or all of them", () => {
    const values = { brand: "samsung", color: "4", "attr.net": "5G", "attr.size.min": "6.1", "attr.nfc": "true", in_stock: "true", search: "x" };
    const active = activeFilters(values, facets);
    expect(active.map((filter) => filter.label)).toEqual(["فقط کالاهای موجود", "سامسونگ", "مشکی", "شبکه: 5G", "اندازه از ۶.۱ اینچ", "NFC"]);
    expect(applyChanges(values, active[1]!.clear)).not.toHaveProperty("brand");
    expect(applyChanges(values, clearAll(active))).toEqual({ search: "x" });
  });

  it("tells filter params from the other params of a list", () => {
    expect(["brand", "attr.net", "attr.size.min"].every(isFilterKey)).toBe(true);
    expect(["page", "search", "category", "ordering"].some(isFilterKey)).toBe(false);
  });
});
