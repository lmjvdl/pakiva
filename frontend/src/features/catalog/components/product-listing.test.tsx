import { beforeEach, describe, expect, it, vi } from "vitest";

const { getProducts, getFacets, notFound } = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getFacets: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/features/catalog/api", () => ({ getProducts, getFacets }));
vi.mock("@/lib/env/server", () => ({ serverEnv: { PRODUCTS_PAGE_SIZE: 24 } }));

import { ApiError } from "@/lib/api/server";

import { ProductListing } from "./product-listing";

const render = () => ProductListing({ basePath: "/products", fixedParams: {}, params: { page: "9" } });

describe("ProductListing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getFacets.mockResolvedValue({});
  });

  it("turns an out-of-range page (API 404) into a Next.js 404", async () => {
    getProducts.mockRejectedValue(new ApiError("not found", 404));
    await expect(render()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalledOnce();
  });

  it("rethrows other API failures", async () => {
    getProducts.mockRejectedValue(new ApiError("boom", 500));
    await expect(render()).rejects.toThrow("boom");
    expect(notFound).not.toHaveBeenCalled();
  });
});
