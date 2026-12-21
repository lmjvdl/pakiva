import { describe, expect, it } from "vitest";

import { voucherFields } from "@/features/treasury/lib/voucher-fields";

const names = (kind: Parameters<typeof voucherFields>[0]) => voucherFields(kind).map((field) => field.name);

describe("voucherFields", () => {
  it("lets receipts and payments pick a party or a ledger account", () => {
    for (const kind of ["receipt", "payment"] as const) expect(names(kind)).toEqual(expect.arrayContaining(["party", "counter_account"]));
  });

  it("transfers need a destination money account and no party", () => {
    const fields = voucherFields("transfer");
    expect(fields.map((f) => f.name)).not.toContain("party");
    expect(fields.find((f) => f.name === "counter_account")).toMatchObject({ required: true, optionsFrom: { path: "treasury/money-accounts/" } });
  });

  it("always carries the kind so the API knows the direction", () => {
    expect(voucherFields("payment")[0]).toMatchObject({ name: "kind", readOnly: true });
  });
});
