import { describe, expect, it } from "vitest";

import { productItem } from "./items";

const product = {
  id: 7,
  title: "یخچال",
  final_price: 5_000_000,
  brand: { id: 1, name: "برند", slug: "brand", icon: null },
  category: { id: 2, name: "یخچال و فریزر", slug: "fridge" },
};

describe("productItem", () => {
  it("maps a product to a GA4 item priced in Toman", () => {
    expect(productItem(product)).toEqual({
      item_id: "7", item_name: "یخچال", item_brand: "برند", item_category: "یخچال و فریزر",
      item_variant: undefined, price: 5_000_000, quantity: 1,
    });
  });
  it("carries quantity and color variant", () => {
    expect(productItem(product, { quantity: 3, variant: "سفید" })).toMatchObject({ quantity: 3, item_variant: "سفید" });
  });
});
