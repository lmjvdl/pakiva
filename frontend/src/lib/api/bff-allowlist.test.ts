import { describe, expect, it } from "vitest";

import { BFF_PUBLIC_PATHS, isAllowedBffPath } from "./bff-allowlist";

describe("bff allow-list", () => {
  it("lets the notify-me and marketing consent calls through", () => {
    expect(isAllowedBffPath("alerts/")).toBe(true);
    expect(isAllowedBffPath("alerts/12/")).toBe(true);
    expect(isAllowedBffPath("marketing/consent/")).toBe(true);
    expect(isAllowedBffPath("marketing/unsubscribe/")).toBe(true);
  });

  it("keeps everything else closed", () => {
    expect(isAllowedBffPath("admin/orders/")).toBe(false);
    expect(isAllowedBffPath("alerts/../admin/")).toBe(false);
  });

  it("serves the opt-out link without a session", () => {
    expect(BFF_PUBLIC_PATHS).toContain("marketing/unsubscribe/");
  });
});
