import { describe, expect, it } from "vitest";

import { addGuestItem, parseGuestItems, setGuestQuantity } from "./guest-cart";

describe("guest cart", () => {
  it("adds and accumulates quantities", () => {
    const once = addGuestItem([], 1, 2);
    expect(addGuestItem(once, 1, 3)).toEqual([{ product_id: 1, quantity: 5 }]);
  });
  it("removes at zero and caps at 100", () => {
    expect(setGuestQuantity([{ product_id: 1, quantity: 2 }], 1, 0)).toEqual([]);
    expect(setGuestQuantity([], 1, 500)[0]?.quantity).toBe(100);
  });
  it("changes one line without touching the others or reordering", () => {
    const items = [{ product_id: 1, quantity: 1 }, { product_id: 2, quantity: 1 }, { product_id: 3, quantity: 1 }];
    expect(setGuestQuantity(items, 1, 2)).toEqual([{ product_id: 1, quantity: 2 }, { product_id: 2, quantity: 1 }, { product_id: 3, quantity: 1 }]);
    expect(setGuestQuantity(items, 2, 0).map((i) => i.product_id)).toEqual([1, 3]);
    expect(addGuestItem(items, 3, 4).map((i) => [i.product_id, i.quantity])).toEqual([[1, 1], [2, 1], [3, 5]]);
  });
  it("tolerates corrupted storage", () => {
    expect(parseGuestItems("not json")).toEqual([]);
    expect(parseGuestItems('[{"product_id":"x"}]')).toEqual([]);
    expect(parseGuestItems(null)).toEqual([]);
  });
});
