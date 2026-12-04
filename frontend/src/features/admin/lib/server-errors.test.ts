import { describe, expect, it } from "vitest";

import { fieldErrors, listErrors, splitServerErrors } from "./server-errors";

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
  it("splits field errors from errors that match no input", () => {
    const errors = { slug: ["تکراری"], non_field_errors: ["ناسازگار"], unknown: ["x"] };
    expect(splitServerErrors(errors, ["slug"])).toEqual({ fields: { slug: "تکراری" }, general: "ناسازگار x" });
  });
  it("has no general error when every key matches an input", () => {
    expect(splitServerErrors({ slug: ["تکراری"] }, ["slug"])).toEqual({ fields: { slug: "تکراری" }, general: undefined });
  });
  it("treats a bare message as general", () => {
    expect(splitServerErrors("خطا", ["slug"])).toEqual({ fields: {}, general: "خطا" });
  });
});
