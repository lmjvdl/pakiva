import { expect, it } from "vitest";

import { isOutsideIran } from "./geo";

const headers = (init: Record<string, string>) => new Headers(init);

it("flags a known foreign country", () => {
  expect(isOutsideIran(headers({ "ar-real-country": "DE" }))).toBe(true);
  expect(isOutsideIran(headers({ "cf-ipcountry": "us" }))).toBe(true);
});

it("does not flag Iran, unknown or missing countries", () => {
  expect(isOutsideIran(headers({ "ar-real-country": "IR" }))).toBe(false);
  expect(isOutsideIran(headers({ "cf-ipcountry": "XX" }))).toBe(false);
  expect(isOutsideIran(headers({}))).toBe(false);
});
