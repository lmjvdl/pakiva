import { expect, it } from "vitest";

import { adminPhotoHref } from "@/features/admin/resources/returns/return-options";

it("maps the admin API photo route to the admin BFF route", () => {
  expect(adminPhotoHref("/api/admin/returns/photos/4/")).toBe("/bff-admin/returns/photos/4/");
});
