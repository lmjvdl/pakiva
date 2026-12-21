import { describe, expect, it } from "vitest";

import { isAccountPath } from "@/features/profile/lib/account-paths";

describe("isAccountPath", () => {
  it("matches the account panel sections and their sub-pages", () => {
    expect(isAccountPath("/profile")).toBe(true);
    expect(isAccountPath("/orders/PK1")).toBe(true);
  });

  it("ignores catalog pages and look-alike prefixes", () => {
    expect(isAccountPath("/products")).toBe(false);
    expect(isAccountPath("/profiles")).toBe(false);
  });
});
