import { describe, expect, it } from "vitest";

import { computePlacement } from "./placement";

const viewport = { width: 1000, height: 800 };
const popover = { width: 320, height: 200 };

describe("computePlacement", () => {
  it("opens below the target and centers on it", () => {
    const placement = computePlacement({ top: 100, left: 400, width: 100, height: 40 }, popover, viewport);
    expect(placement.side).toBe("bottom");
    expect(placement.top).toBe(100 + 40 + 14);
    expect(placement.left).toBe(450 - 160);
    expect(placement.arrow).toBe(160);
  });

  it("flips above when there is no room below", () => {
    const placement = computePlacement({ top: 700, left: 400, width: 100, height: 40 }, popover, viewport);
    expect(placement.side).toBe("top");
    expect(placement.top).toBe(700 - 200 - 14);
  });

  it("stays inside the viewport horizontally and points the arrow at the target", () => {
    const start = computePlacement({ top: 100, left: 0, width: 40, height: 40 }, popover, viewport);
    expect(start.left).toBe(12);
    expect(start.arrow).toBe(18);
    const end = computePlacement({ top: 100, left: 960, width: 40, height: 40 }, popover, viewport);
    expect(end.left).toBe(1000 - 320 - 12);
    expect(end.arrow).toBeGreaterThan(160);
    expect(end.arrow).toBeLessThanOrEqual(320 - 18);
  });

  it("never leaves the screen on a tiny viewport", () => {
    const placement = computePlacement({ top: 10, left: 10, width: 50, height: 30 }, { width: 300, height: 400 }, { width: 320, height: 380 });
    expect(placement.top).toBeGreaterThanOrEqual(12);
    expect(placement.left).toBeGreaterThanOrEqual(12);
  });

  it("prefers the roomier side when neither fits", () => {
    const placement = computePlacement({ top: 400, left: 400, width: 100, height: 40 }, { width: 320, height: 500 }, { width: 1000, height: 700 });
    expect(placement.side).toBe("top");
  });
});
