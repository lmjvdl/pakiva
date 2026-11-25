import { describe, expect, it } from "vitest";

import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("allows local paths", () => expect(safeNextPath("/checkout")).toBe("/checkout"));
  it("blocks external and protocol-relative URLs", () => {
    expect(safeNextPath("https://evil.test")).toBe("/profile");
    expect(safeNextPath("//evil.test")).toBe("/profile");
    expect(safeNextPath("/\\evil")).toBe("/profile");
    expect(safeNextPath(undefined)).toBe("/profile");
  });
});
