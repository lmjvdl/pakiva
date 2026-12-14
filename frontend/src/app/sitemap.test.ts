import { describe, expect, it, vi } from "vitest";

const { getSitemapEntries } = vi.hoisted(() => ({ getSitemapEntries: vi.fn() }));
vi.mock("@/features/seo/api", () => ({ getSitemapEntries }));

import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists every public page with its last change date", async () => {
    getSitemapEntries.mockResolvedValue({
      products: [{ slug: "یخچال", updated_at: "2026-12-01T10:00:00Z" }],
      categories: [{ slug: "fridge", updated_at: "2026-11-01T10:00:00Z" }],
      brands: [],
      articles: Array.from({ length: 150 }, (_, i) => ({ slug: `a${i}`, updated_at: "2026-10-01T10:00:00Z" })),
    });
    const entries = await sitemap();
    const product = entries.find((entry) => entry.url.includes("/product/"));
    expect(product?.lastModified).toBe("2026-12-01T10:00:00Z");
    expect(entries.filter((entry) => entry.url.includes("/articles/a"))).toHaveLength(150);
  });
});
