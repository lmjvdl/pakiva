import { describe, expect, it } from "vitest";

import { INSTALL_SNOOZE_MS, isIosSafari, isSnoozed } from "./install";

describe("isSnoozed", () => {
  const now = 1_000_000_000_000;
  it("is false when never dismissed", () => expect(isSnoozed(null, now)).toBe(false));
  it("is true inside the snooze window", () => expect(isSnoozed(String(now - 1000), now)).toBe(true));
  it("is false once the window has passed", () => expect(isSnoozed(String(now - INSTALL_SNOOZE_MS - 1), now)).toBe(false));
  it("ignores garbage values", () => expect(isSnoozed("abc", now)).toBe(false));
});

describe("isIosSafari", () => {
  it("detects Safari on iPhone", () => {
    expect(isIosSafari("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Version/17.0 Mobile Safari/604.1")).toBe(true);
  });
  it("rejects Chrome on iOS and desktop browsers", () => {
    expect(isIosSafari("Mozilla/5.0 (iPhone) AppleWebKit CriOS/120 Mobile Safari")).toBe(false);
    expect(isIosSafari("Mozilla/5.0 (Windows NT 10.0) Chrome/120")).toBe(false);
  });
});
