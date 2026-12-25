import { expect, it } from "vitest";

import { edgeScrollStep } from "./drag-auto-scroll";

it("scrolls only near the edges, faster the closer the pointer is to (or past) them", () => {
  expect(edgeScrollStep(400, 800)).toBe(0);
  expect(edgeScrollStep(750, 800)).toBeGreaterThan(0);
  expect(edgeScrollStep(799, 800)).toBeGreaterThan(edgeScrollStep(750, 800));
  expect(edgeScrollStep(2000, 800)).toBe(22);
  expect(edgeScrollStep(5, 800)).toBeLessThan(0);
});
