import { describe, expect, it } from "vitest";

import { chequeActions, chequeCreateFields } from "@/features/treasury/lib/cheque-config";

describe("cheque config", () => {
  it("offers deposit, endorse and return for a cheque in hand", () => {
    expect((chequeActions.in_hand ?? []).map((a) => a.path)).toEqual(["deposit", "endorse", "return"]);
  });

  it("offers no next step for settled cheques", () => {
    for (const status of ["cleared", "paid", "endorsed", "returned", "cancelled"]) expect(chequeActions[status]).toBeUndefined();
  });

  it("issued cheques need the drawing bank account, received ones the drawer's bank name", () => {
    expect(chequeCreateFields("issued").map((f) => f.name)).toContain("bank_account");
    expect(chequeCreateFields("received").map((f) => f.name)).toContain("bank_name");
  });
});
