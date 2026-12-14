import { describe, expect, it } from "vitest";

import { sourceLabel } from "@/features/accounting/lib/labels";

describe("sourceLabel", () => {
  it("names known posting events in Persian", () => {
    expect(sourceLabel("order", "paid")).toBe("پرداخت سفارش اینترنتی");
  });

  it("falls back to the raw type and action for unknown events", () => {
    expect(sourceLabel("x", "y")).toBe("x / y");
  });
});
