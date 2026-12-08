import { describe, expect, it } from "vitest";

import { feedbackFormSchema } from "./index";

const valid = { kind: "suggestion", topic: "website", message: "پیشنهاد می‌کنم فیلترها ساده‌تر شوند", satisfaction: null, name: "", mobile: "", email: "", website: "" };

describe("feedbackFormSchema", () => {
  it("allows anonymous submissions", () => {
    expect(feedbackFormSchema.safeParse(valid).success).toBe(true);
  });
  it("normalizes Persian digits in the mobile number and validates it", () => {
    const ok = feedbackFormSchema.safeParse({ ...valid, mobile: "۰۹۱۲۳۴۵۶۷۸۹" });
    expect(ok.success && ok.data.mobile).toBe("09123456789");
    expect(feedbackFormSchema.safeParse({ ...valid, mobile: "123" }).success).toBe(false);
  });
  it("validates email and message length", () => {
    expect(feedbackFormSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(feedbackFormSchema.safeParse({ ...valid, message: "کوتاه" }).success).toBe(false);
  });
});
