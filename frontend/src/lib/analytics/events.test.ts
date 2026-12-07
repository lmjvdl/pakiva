import { afterEach, describe, expect, it, vi } from "vitest";

import { isTrackedPath, itemsValue, track, type AnalyticsItem } from "./events";

const item = (price: number, quantity: number): AnalyticsItem => ({ item_id: "1", item_name: "x", price, quantity });

describe("analytics events", () => {
  afterEach(() => {
    delete window.gtag;
  });

  it("sums unit price times quantity", () => {
    expect(itemsValue([item(1000, 2), item(500, 1)])).toBe(2500);
  });

  it("does nothing while the tag is not loaded", () => {
    expect(() => track({ name: "search", params: { search_term: "یخچال" } })).not.toThrow();
  });

  it("forwards events to gtag when loaded", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track({ name: "search", params: { search_term: "یخچال" } });
    expect(gtag).toHaveBeenCalledWith("event", "search", { search_term: "یخچال" });
  });

  it("keeps private areas out of analytics", () => {
    expect(isTrackedPath("/admin/orders")).toBe(false);
    expect(isTrackedPath("/payment/result")).toBe(false);
    expect(isTrackedPath("/checkout")).toBe(false);
    expect(isTrackedPath("/product/fridge")).toBe(true);
    expect(isTrackedPath("/")).toBe(true);
    expect(isTrackedPath("/ordersx")).toBe(true);
  });
});
