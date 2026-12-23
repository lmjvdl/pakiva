import { describe, expect, it } from "vitest";

import { returnFormSchema } from "@/features/returns/schemas";

const line = { order_item: 1, selected: true, quantity: "1", reason: "3", note: "" };
const base = { lines: [line], note: "", refund_iban: "IR062960000000100324200001", refund_holder: "علی رضایی", owner_confirmed: true };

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
  it.each([{ refund_iban: "IR12" }, { refund_iban: "" }, { refund_holder: "" }, { owner_confirmed: false }])("needs the buyer's own refund account: %o", (change) => {
    expect(returnFormSchema.safeParse({ ...base, ...change }).success).toBe(false);
  });
});
