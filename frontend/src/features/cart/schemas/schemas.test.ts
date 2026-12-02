import { describe, expect, it } from "vitest";

import { cartSchema, emptyCart } from "./index";

describe("cartSchema", () => {
  it("accepts the empty cart and unavailable lines", () => {
    expect(cartSchema.parse(emptyCart).items).toEqual([]);
    const parsed = cartSchema.parse({ ...emptyCart, items: [{ product_id: 9, variant_id: null, variant: null, available: false }] });
    expect(parsed.items[0]?.available).toBe(false);
  });
  it("rejects malformed totals", () => {
    expect(cartSchema.safeParse({ ...emptyCart, total: "x" }).success).toBe(false);
  });
});
