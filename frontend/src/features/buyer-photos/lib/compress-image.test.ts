import { describe, expect, it } from "vitest";

import { compressImage, fitWithin } from "@/features/buyer-photos/lib/compress-image";

describe("fitWithin", () => {
  it("shrinks the longest edge and keeps the aspect ratio", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("never enlarges a small image", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

describe("compressImage", () => {
  it("returns the original file when the browser cannot decode it", async () => {
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    expect(await compressImage(file)).toBe(file);
  });
});
