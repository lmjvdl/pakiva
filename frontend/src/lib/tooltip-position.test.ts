import { describe, expect, it } from "vitest";

import { placeTooltip } from "./tooltip-position";

const bubble = { width: 80, height: 30 };

describe("placeTooltip", () => {
  it("centers above the anchor", () => {
    const placed = placeTooltip({ left: 200, top: 200, width: 40, height: 40 }, bubble, 1000);
    expect(placed).toMatchObject({ left: 180, top: 160, side: "top", arrowLeft: 40 });
  });

  it("flips below when there is no room above", () => {
    const placed = placeTooltip({ left: 200, top: 10, width: 40, height: 40 }, bubble, 1000);
    expect(placed).toMatchObject({ side: "bottom", top: 60 });
  });

  it("stays inside the viewport and keeps the arrow on the anchor", () => {
    const placed = placeTooltip({ left: 0, top: 200, width: 20, height: 20 }, bubble, 1000);
    expect(placed.left).toBe(8);
    expect(placed.arrowLeft).toBe(12);
    const right = placeTooltip({ left: 990, top: 200, width: 10, height: 20 }, bubble, 1000);
    expect(right.left).toBe(912);
    expect(right.arrowLeft).toBe(68);
  });
});
