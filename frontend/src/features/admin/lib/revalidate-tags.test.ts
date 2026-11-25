import { describe, expect, it } from "vitest";

import { tagsForAdminPath } from "./revalidate-tags";

describe("tagsForAdminPath", () => {
  it("maps admin resources to storefront cache tags", () => {
    expect(tagsForAdminPath("catalog/products/5/")).toEqual(["products"]);
    expect(tagsForAdminPath("catalog/categories/")).toEqual(["categories", "products"]);
    expect(tagsForAdminPath("catalog/brands/2/")).toEqual(["brands", "products"]);
    expect(tagsForAdminPath("content/banners/1/")).toEqual(["banners"]);
    expect(tagsForAdminPath("content/articles/1/publish/")).toEqual(["articles"]);
    expect(tagsForAdminPath("sms/providers/")).toEqual([]);
  });
});
