import { describe, expect, it } from "vitest";

import { buildHref, hasActiveFilters, pickListingParams } from "./listing-params";

describe("pickListingParams", () => {
  it("keeps known keys and attr.* filters, drops the rest", () => {
    expect(pickListingParams({ page: "2", evil: "x", "attr.color": "red", brand: ["a", "b"], empty: "" })).toEqual({
      page: "2",
      "attr.color": "red",
      brand: "a",
    });
  });
});

describe("hasActiveFilters", () => {
  it("ignores page and ordering", () => {
    expect(hasActiveFilters({ page: "2", ordering: "final_price" })).toBe(false);
    expect(hasActiveFilters({ brand: "x" })).toBe(true);
  });
});

describe("buildHref", () => {
  it("applies and removes overrides", () => {
    expect(buildHref("/search", { search: "a", page: "3" }, { page: null, ordering: "final_price" })).toBe(
      "/search?search=a&ordering=final_price",
    );
    expect(buildHref("/search", {}, {})).toBe("/search");
  });
});
