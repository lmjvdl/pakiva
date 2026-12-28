// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { ogImageResponse } from "./respond";

vi.mock("server-only", () => ({}));
vi.mock("./compose", () => ({ composeOgImage: vi.fn(async () => Buffer.from("jpeg")) }));

afterEach(() => vi.unstubAllGlobals());

const respond = (picture: () => Promise<string | null>) => ogImageResponse(picture, "frame-product", "products");
const expectFallback = (response: Response) => {
  expect(response.status).toBe(302);
  expect(response.headers.get("location")).toMatch(/\/og\/products\.jpg$/);
};

it("serves the framed picture as a cacheable JPEG", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("photo")));
  const response = await respond(async () => "/media/products/a.webp");
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
  expect(response.headers.get("cache-control")).toContain("public");
});

it("redirects to the static card when there is no usable picture", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
  expectFallback(await respond(async () => null));
  expectFallback(await respond(async () => "/media/gone.webp"));
  expectFallback(await respond(async () => { throw new Error("backend is down"); }));
});
