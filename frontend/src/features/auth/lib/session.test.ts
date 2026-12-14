import { afterEach, describe, expect, it, vi } from "vitest";

import { revokeRefreshToken } from "./session";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

describe("revokeRefreshToken", () => {
  it("posts the refresh token to the backend logout endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await revokeRefreshToken("r1");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8000/api/accounts/token/logout/");
    expect(init.body).toBe(JSON.stringify({ refresh: "r1" }));
  });

  it("does nothing without a token and swallows network errors", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("down"));
    vi.stubGlobal("fetch", fetchMock);
    await revokeRefreshToken(undefined);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(revokeRefreshToken("r1")).resolves.toBeUndefined();
  });
});
