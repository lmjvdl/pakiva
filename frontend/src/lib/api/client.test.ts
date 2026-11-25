import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { requestJson } from "./client";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => vi.unstubAllGlobals());

describe("requestJson", () => {
  it("never sends credentials cross-origin (wildcard CORS would block the request)", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, message: "ok", data: [], errors: null })));
    vi.stubGlobal("fetch", fetchMock);
    await requestJson({ method: "POST", path: "/cart/guest-preview/", schema: z.array(z.unknown()), base: "http://localhost:8000/api" });
    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].credentials).toBe("same-origin");
  });
  it("returns a failed result instead of throwing on network errors or non-JSON replies", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    expect((await requestJson({ method: "GET", path: "/x", schema: z.unknown() })).ok).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>502</html>", { status: 502 })));
    const result = await requestJson({ method: "GET", path: "/x", schema: z.unknown() });
    expect(result.ok).toBe(false);
    expect(result.message).toBeTruthy();
  });
});
