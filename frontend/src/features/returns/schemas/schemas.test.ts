import { describe, expect, it } from "vitest";

import { returnFormSchema } from "@/features/returns/schemas";

const line = { order_item: 1, selected: true, quantity: "1", reason: "3", note: "" };
const base = { lines: [line], note: "", refund_iban: "", refund_holder: "" };

describe("returnFormSchema", () => {
  it("accepts a selected line with a reason", () => {
    expect(returnFormSchema.safeParse(base).success).toBe(true);
  });
  it("needs at least one selected line", () => {
    const result = returnFormSchema.safeParse({ ...base, lines: [{ ...line, selected: false }] });
    expect(result.success).toBe(false);
  });
  it("needs a reason on every selected line", () => {
    const result = returnFormSchema.safeParse({ ...base, lines: [{ ...line, reason: "" }] });
    expect(result.error?.issues[0]?.path).toEqual(["lines", 0, "reason"]);
  });
  it("validates the IBAN only when given", () => {
    expect(returnFormSchema.safeParse({ ...base, refund_iban: "IR12" }).success).toBe(false);
    expect(returnFormSchema.safeParse({ ...base, refund_iban: "IR062960000000100324200001" }).success).toBe(true);
  });
});
