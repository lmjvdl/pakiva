import { describe, expect, it } from "vitest";

import { reviewFormSchema } from "./index";

const valid = { rating: 4, title: "", body: "", pros: [], cons: [], recommend: null };

describe("reviewFormSchema", () => {
  it("accepts a rating-only review", () => {
    expect(reviewFormSchema.safeParse(valid).success).toBe(true);
  });
  it("requires a rating", () => {
    expect(reviewFormSchema.safeParse({ ...valid, rating: 0 }).success).toBe(false);
  });
  it("rejects a too-short body but allows an empty one", () => {
    expect(reviewFormSchema.safeParse({ ...valid, body: "کوتاه" }).success).toBe(false);
    expect(reviewFormSchema.safeParse({ ...valid, body: "این یک دیدگاه کامل است" }).success).toBe(true);
  });
  it("limits pros and cons to five short points", () => {
    expect(reviewFormSchema.safeParse({ ...valid, pros: ["الف", "ب", "ج", "د", "ه", "و"] }).success).toBe(false);
    expect(reviewFormSchema.safeParse({ ...valid, cons: ["x".repeat(81)] }).success).toBe(false);
  });
});
