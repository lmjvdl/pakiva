import { describe, expect, it } from "vitest";

import { contractPayload } from "@/features/installments/lib/installment-config";

describe("contractPayload", () => {
  it("nests the flat item and guarantor fields into lists", () => {
    const payload = contractPayload({ party: "1", months: 6, product: "2", variant: 7, quantity: 1, unit_price: 100, serial: "", guarantor_name: "ضامن", guarantor_mobile: "0912" });
    expect(payload).toEqual({ party: "1", months: 6, items: [{ product: "2", variant: 7, quantity: 1, unit_price: 100, serial: "" }], guarantors: [{ name: "ضامن", mobile: "0912" }] });
  });

  it("sends no guarantor when the name is empty", () => {
    expect(contractPayload({ product: "2", quantity: 1, unit_price: 100, serial: "", guarantor_name: "", guarantor_mobile: "" }).guarantors).toEqual([]);
  });
});
