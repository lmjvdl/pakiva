import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env/public", () => ({ publicEnv: { NEXT_PUBLIC_MEDIA_URL: "https://shop.example.com/" } }));

import { mediaUrl } from "./media";

describe("mediaUrl", () => {
  it("returns null for empty values", () => {
    expect(mediaUrl(null)).toBeNull();
    expect(mediaUrl("")).toBeNull();
  });

  it("roots relative paths on the public media origin", () => {
    expect(mediaUrl("/media/products/a.jpg")).toBe("https://shop.example.com/media/products/a.jpg");
    expect(mediaUrl("products/a.jpg")).toBe("https://shop.example.com/media/products/a.jpg");
  });

  it("re-roots absolute URLs built from an internal host", () => {
    expect(mediaUrl("http://backend:8000/media/products/a.jpg")).toBe("https://shop.example.com/media/products/a.jpg");
  });

  it("leaves external non-media URLs untouched", () => {
    expect(mediaUrl("https://cdn.example.org/x.png")).toBe("https://cdn.example.org/x.png");
  });
});
