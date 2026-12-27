import { describe, expect, it } from "vitest";

import type { ProductDetail } from "@/features/catalog/schemas";

import { torobMeta } from "./torob-meta";

const variants = [
  { id: 1, option_name: "", name: "مشکی", final_price: 90_000, in_stock: false },
  { id: 2, option_name: "بزرگ", name: "سفید", final_price: 110_000, in_stock: true },
];
const product = (overrides: Record<string, unknown> = {}) =>
  ({ id: 7, title: "کالا", final_price: 100_000, in_stock: true, warranty_info: "", variants: [], ...overrides }) as unknown as ProductDetail;

describe("torobMeta", () => {
  it("describes a product without variants in Toman and omits an empty guarantee", () => {
    expect(torobMeta(product())).toEqual({ product_id: "7", product_name: "کالا", product_price: "100000", availability: "instock" });
  });

  it("uses the first available variant by default", () => {
    expect(torobMeta(product({ variants }))).toMatchObject({ product_id: "7_2", product_name: "کالا - بزرگ · سفید", product_price: "110000" });
  });

  it("describes the requested variant even when it is out of stock", () => {
    expect(torobMeta(product({ variants }), 1)).toMatchObject({ product_id: "7_1", product_price: "90000", availability: "outofstock" });
  });

  it("adds the guarantee when the product has one", () => {
    expect(torobMeta(product({ warranty_info: "۱۸ ماه" })).guarantee).toBe("۱۸ ماه");
  });
});
