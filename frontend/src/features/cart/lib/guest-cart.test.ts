import { describe, expect, it } from "vitest";

import { addGuestItem, parseGuestItems, setGuestQuantity } from "./guest-cart";

const line = (product_id: number, quantity: number, variant_id: number | null = null) => ({ product_id, variant_id, quantity });

describe("guest cart", () => {
  it("adds and accumulates quantities", () => {
    const once = addGuestItem([], 1, null, 2);
    expect(addGuestItem(once, 1, null, 3)).toEqual([line(1, 5)]);
  });
  it("removes at zero and caps at 100", () => {
    expect(setGuestQuantity([line(1, 2)], 1, null, 0)).toEqual([]);
    expect(setGuestQuantity([], 1, null, 500)[0]?.quantity).toBe(100);
  });
  it("changes one line without touching the others or reordering", () => {
    const items = [line(1, 1), line(2, 1), line(3, 1)];
    expect(setGuestQuantity(items, 1, null, 2)).toEqual([line(1, 2), line(2, 1), line(3, 1)]);
    expect(setGuestQuantity(items, 2, null, 0).map((i) => i.product_id)).toEqual([1, 3]);
    expect(addGuestItem(items, 3, null, 4).map((i) => [i.product_id, i.quantity])).toEqual([[1, 1], [2, 1], [3, 5]]);
  });
  it("keeps one line per color of the same product", () => {
    const items = addGuestItem(addGuestItem([], 1, 10, 1), 1, 11, 2);
    expect(items).toEqual([line(1, 1, 10), line(1, 2, 11)]);
    expect(setGuestQuantity(items, 1, 10, 0)).toEqual([line(1, 2, 11)]);
    expect(addGuestItem(items, 1, 11, 1)).toEqual([line(1, 1, 10), line(1, 3, 11)]);
  });
  it("tolerates corrupted storage and upgrades items stored before colors existed", () => {
    expect(parseGuestItems("not json")).toEqual([]);
    expect(parseGuestItems('[{"product_id":"x"}]')).toEqual([]);
    expect(parseGuestItems(null)).toEqual([]);
    expect(parseGuestItems('[{"product_id":1,"quantity":2}]')).toEqual([line(1, 2)]);
  });
});
