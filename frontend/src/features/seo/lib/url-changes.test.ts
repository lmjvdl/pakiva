import { afterEach, describe, expect, it, vi } from "vitest";

import { findUrlChange, isTrackedPath, loadUrlChanges, resetUrlChangesCache } from "./url-changes";


const body = (redirects: Record<string, string>, gone: string[]) => ({ success: true, message: "", data: { redirects, gone }, errors: null });

afterEach(() => {
  resetUrlChangesCache();
  vi.unstubAllGlobals();
});

describe("url changes", () => {
  it("finds redirects and gone paths, decoding Persian slugs", () => {
    const changes = { redirects: new Map([["/product/یخچال-قدیم", "/product/یخچال-جدید"]]), gone: new Set(["/brand/x"]) };
    expect(findUrlChange(changes, encodeURI("/product/یخچال-قدیم"))).toEqual({ kind: "redirect", to: "/product/یخچال-جدید" });
    expect(findUrlChange(changes, "/brand/x/")).toEqual({ kind: "gone" });
    expect(findUrlChange(changes, "/brand/y")).toBeNull();
  });

  it("tracks only slug pages", () => {
    expect(isTrackedPath("/product/a")).toBe(true);
    expect(isTrackedPath("/articles/a")).toBe(true);
    expect(isTrackedPath("/product/a/b")).toBe(false);
    expect(isTrackedPath("/products")).toBe(false);
  });

  it("caches for a minute and keeps the last good copy when the backend fails", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(body({ "/brand/a": "/brand/b" }, []))))
      .mockRejectedValueOnce(new Error("down"));
    vi.stubGlobal("fetch", fetchMock);
    const first = await loadUrlChanges("http://api", 0);
    expect(first.redirects.get("/brand/a")).toBe("/brand/b");
    await loadUrlChanges("http://api", 30_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const stale = await loadUrlChanges("http://api", 61_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(stale.redirects.get("/brand/a")).toBe("/brand/b");
    await loadUrlChanges("http://api", 90_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
