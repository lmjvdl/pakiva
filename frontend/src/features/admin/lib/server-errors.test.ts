import { describe, expect, it } from "vitest";

import { fieldErrors, listErrors } from "./server-errors";

describe("server errors", () => {
  it("maps nested list errors by item position", () => {
    const errors = { attributes: [{}, { value_number: ["عدد معتبر نیست."] }] };
    expect(listErrors(errors, "attributes").items).toEqual([undefined, "عدد معتبر نیست."]);
  });
  it("treats a plain list error as general", () => {
    expect(listErrors({ variants: ["تکراری"] }, "variants")).toEqual({ items: [], general: "تکراری" });
  });
  it("picks top-level field errors", () => {
    expect(fieldErrors({ slug: ["تکراری"], other: ["x"] }, ["slug"])).toEqual({ slug: "تکراری" });
  });
});
