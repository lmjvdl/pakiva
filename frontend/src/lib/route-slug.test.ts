import { describe, expect, it } from "vitest";

import { routeSlug } from "./route-slug";

const slugOf = (slug: string) => routeSlug(Promise.resolve({ slug }));

describe("routeSlug", () => {
  it("decodes a percent-encoded Persian slug", async () => {
    expect(await slugOf(encodeURIComponent("آویز-موبایل-3"))).toBe("آویز-موبایل-3");
  });
  it("leaves plain and already decoded slugs alone", async () => {
    expect(await slugOf("rds-a23")).toBe("rds-a23");
    expect(await slugOf("آویز-موبایل")).toBe("آویز-موبایل");
  });
  it("keeps a malformed slug as it is, so the page answers 404 instead of crashing", async () => {
    expect(await slugOf("%E0%A4%A")).toBe("%E0%A4%A");
  });
});
