import { describe, expect, it } from "vitest";

import { bankOfIban, isValidIban, normalizeIban } from "@/features/refund-account/lib/iban";

describe("iban", () => {
  it("accepts a valid IBAN in any spelling", () => {
    expect(isValidIban("IR062960000000100324200001")).toBe(true);
    expect(isValidIban("ir06 2960 0000 0010 0324 2000 01")).toBe(true);
  });
  it("rejects wrong length, checksum and country", () => {
    expect(isValidIban("IR06296000000010032420000")).toBe(false);
    expect(isValidIban("IR062960000000100324200002")).toBe(false);
    expect(isValidIban("DE89370400440532013000")).toBe(false);
  });
  it("normalizes separators and case", () => {
    expect(normalizeIban(" ir06-2960 ")).toBe("IR062960");
  });
  it("accepts Persian digits and a number typed without IR", () => {
    expect(normalizeIban("۰۶۲۹۶۰۰۰۰۰۰۰۱۰۰۳۲۴۲۰۰۰۰۱")).toBe("IR062960000000100324200001");
  });
  it("names the bank of a valid IBAN only", () => {
    expect(bankOfIban("IR820540102680020817909002")).toBe("پارسیان");
    expect(bankOfIban("IR820540102680020817909003")).toBe("");
  });
});
