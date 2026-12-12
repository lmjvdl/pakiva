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
    expect(tagsForAdminPath("community/reviews/3/moderate/")).toEqual(["reviews"]);
    expect(tagsForAdminPath("community/buyer-photos/3/moderate/")).toEqual(["buyer-photos"]);
    expect(tagsForAdminPath("community/answers/3/")).toEqual(["qa"]);
    expect(tagsForAdminPath("community/comments/")).toEqual(["comments"]);
    expect(tagsForAdminPath("community/surveys/")).toEqual(["surveys"]);
    expect(tagsForAdminPath("community/feedback/")).toEqual([]);
  });
});
