import { describe, expect, it } from "vitest";

import { addressFormSchema } from "./schemas";

const valid = {
  title: "خانه", receiver_name: "علی رضایی", receiver_mobile: "۰۹۱۲۳۴۵۶۷۸۹", province: "8",
  city: "120", postal_code: "۱۲۳۴۵۶۷۸۹۰", address_line: "خیابان ولیعصر، پلاک ۱",
};

describe("addressFormSchema", () => {
  it("normalizes digits", () => {
    const parsed = addressFormSchema.parse(valid);
    expect(parsed.receiver_mobile).toBe("09123456789");
    expect(parsed.postal_code).toBe("1234567890");
  });
  it("accepts a short address of five characters and rejects shorter ones", () => {
    expect(addressFormSchema.safeParse({ ...valid, address_line: "ولیعص" }).success).toBe(true);
    expect(addressFormSchema.safeParse({ ...valid, address_line: "ولی" }).success).toBe(false);
  });
  it("rejects a bad postal code", () => {
    expect(addressFormSchema.safeParse({ ...valid, postal_code: "123" }).success).toBe(false);
  });
});
