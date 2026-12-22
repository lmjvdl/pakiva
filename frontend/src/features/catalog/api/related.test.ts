import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/server", () => ({ serverEnv: { PRODUCTS_PAGE_SIZE: 12 } }));

const apiGet = vi.fn();
vi.mock("@/lib/api/server", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));

import { getRelatedProducts } from "@/features/catalog/api";
import type { ProductDetail } from "@/features/catalog/schemas";

const item = (id: number) => ({ id });
const page = (ids: number[]) => ({ results: ids.map(item) });
const current = { id: 1, category: { slug: "fridge" }, brand: { slug: "snowa" } } as unknown as ProductDetail;

describe("getRelatedProducts", () => {
  beforeEach(() => apiGet.mockReset());

  it("returns same-category products without the current one", async () => {
    apiGet.mockResolvedValueOnce(page([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    const result = await getRelatedProducts(current);
    expect(result.map((p) => p.id)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(apiGet).toHaveBeenCalledTimes(1);
  });

  it("tops up with same-brand products, skipping duplicates", async () => {
    apiGet.mockResolvedValueOnce(page([1, 2])).mockResolvedValueOnce(page([1, 2, 3]));
    const result = await getRelatedProducts(current);
    expect(result.map((p) => p.id)).toEqual([2, 3]);
  });

  it("puts available same-brand products before sold-out same-category ones", async () => {
    const soldOut = { id: 2, in_stock: false };
    const available = { id: 3, in_stock: true };
    apiGet.mockResolvedValueOnce({ results: [soldOut] }).mockResolvedValueOnce({ results: [available] });
    expect((await getRelatedProducts(current)).map((p) => p.id)).toEqual([3, 2]);
  });
});
