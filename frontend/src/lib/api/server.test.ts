import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { apiGet } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/server", () => ({ serverEnv: { API_INTERNAL_URL: "http://backend/api", REVALIDATE_SECONDS: 300 } }));

describe("apiGet", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("marks page renders and still sends the token", async () => {
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ success: true, message: "", data: 1, errors: null }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await apiGet("/x/", z.number(), { token: "t" })).toBe(1);
    expect(fetchMock.mock.calls[0]?.[1].headers).toEqual({ "X-Page-Render": "1", Authorization: "Bearer t" });
  });
});
