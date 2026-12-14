import { describe, expect, it } from "vitest";

import { adjustSchema, receiptLineTotal, receiptPayload, receiptSchema, reorderSchema, signedDelta, stocktakePayload } from "./schemas";

describe("signedDelta", () => {
  it("is positive for an increase and negative for a decrease", () => {
    expect(signedDelta("in", "4")).toBe(4);
    expect(signedDelta("out", "4")).toBe(-4);
  });
});

describe("adjustSchema", () => {
  const valid = { variant: "", kind: "damage", direction: "out", quantity: "3", note: "" } as const;
  it("accepts a normal adjustment", () => {
    expect(adjustSchema.safeParse(valid).success).toBe(true);
  });
  it.each(["", "0", "-2", "1.5", "abc"])("rejects the quantity %j", (quantity) => {
    expect(adjustSchema.safeParse({ ...valid, quantity }).success).toBe(false);
  });
  it("needs a reason", () => {
    expect(adjustSchema.safeParse({ ...valid, kind: "" }).success).toBe(false);
  });
  it("limits the note length", () => {
    expect(adjustSchema.safeParse({ ...valid, note: "x".repeat(301) }).success).toBe(false);
  });
});

describe("reorderSchema", () => {
  it("accepts zero (use the default) and positive numbers only", () => {
    expect(reorderSchema.safeParse({ reorder_level: "0" }).success).toBe(true);
    expect(reorderSchema.safeParse({ reorder_level: "12" }).success).toBe(true);
    expect(reorderSchema.safeParse({ reorder_level: "-1" }).success).toBe(false);
    expect(reorderSchema.safeParse({ reorder_level: "" }).success).toBe(false);
  });
});

describe("receipt form", () => {
  const line = { product: "5", variant: "", quantity: "10", unit_cost: "250000", serials: "" };
  const base = { supplier: "", invoice_number: "", note: "", lines: [line] };

  it("needs at least one line with a product, a quantity and a price", () => {
    expect(receiptSchema.safeParse(base).success).toBe(true);
    expect(receiptSchema.safeParse({ ...base, lines: [] }).success).toBe(false);
    expect(receiptSchema.safeParse({ ...base, lines: [{ ...line, product: "" }] }).success).toBe(false);
    expect(receiptSchema.safeParse({ ...base, lines: [{ ...line, quantity: "0" }] }).success).toBe(false);
    expect(receiptSchema.safeParse({ ...base, lines: [{ ...line, unit_cost: "" }] }).success).toBe(false);
  });

  it("builds numeric ids and null for empty optional ones", () => {
    expect(receiptPayload(base)).toEqual({ supplier: null, invoice_number: "", note: "", lines: [{ product: 5, variant: null, quantity: 10, unit_cost: 250000, serials: [] }] });
    expect(receiptPayload({ ...base, supplier: "3", lines: [{ ...line, variant: "9" }] })).toMatchObject({ supplier: 3, lines: [{ variant: 9 }] });
  });

  it("computes a line total and tolerates unfinished lines", () => {
    expect(receiptLineTotal(line)).toBe(2_500_000);
    expect(receiptLineTotal({ quantity: "", unit_cost: "5" })).toBe(0);
  });
});

describe("stocktakePayload", () => {
  it("sends null for no scope", () => {
    expect(stocktakePayload({ title: "t", note: "", category: "", brand: "" })).toEqual({ title: "t", note: "", category: null, brand: null });
    expect(stocktakePayload({ title: "", note: "", category: "4", brand: "2" })).toMatchObject({ category: 4, brand: 2 });
  });
});
