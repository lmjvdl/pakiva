import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/server", () => ({ serverEnv: {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const { orNotFound } = await import("@/lib/api/not-found");
const { ApiError } = await import("@/lib/api/server");

describe("orNotFound", () => {
  it("returns the resolved value", async () => {
    await expect(orNotFound(Promise.resolve(3))).resolves.toBe(3);
  });

  it("turns an API 404 into notFound()", async () => {
    await expect(orNotFound(Promise.reject(new ApiError("x", 404)))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("rethrows any other error", async () => {
    const error = new ApiError("x", 500);
    await expect(orNotFound(Promise.reject(error))).rejects.toBe(error);
  });
});
