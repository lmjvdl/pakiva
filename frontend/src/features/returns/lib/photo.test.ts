import { expect, it } from "vitest";

import { photoHref } from "@/features/returns/lib/photo";

it("maps the API route to the BFF route", () => {
  expect(photoHref("/api/returns/photos/7/")).toBe("/bff/returns/photos/7/");
});
