import { describe, expect, it } from "vitest";

import { categoryNodeSchema, facetsSchema, paginatedSchema, productListItemSchema } from "./index";

describe("catalog schemas", () => {
  it("parses a recursive category tree", () => {
    const tree = { id: 1, name: "a", slug: "a", icon: null, image: null, depth: 0, children: [{ id: 2, name: "b", slug: "b", icon: "/media/x.png", image: null, depth: 1, children: [] }] };
    expect(categoryNodeSchema.parse(tree).children[0]?.slug).toBe("b");
  });
  it("rejects a product payload missing required fields", () => {
    expect(productListItemSchema.safeParse({ id: 1 }).success).toBe(false);
  });
  it("parses facets and paginated envelopes", () => {
    expect(facetsSchema.parse({ price: { min: null, max: null }, brands: [], attributes: [] }).brands).toEqual([]);
    expect(paginatedSchema(productListItemSchema).parse({ count: 0, next: null, previous: null, results: [] }).count).toBe(0);
  });
});
