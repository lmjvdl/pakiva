import { describe, expect, it } from "vitest";

import { columnTotal, entryPayload, entrySchema } from "@/features/accounting/lib/schemas";

const line = (account: string, debit: string, credit: string) => ({ account, debit, credit, description: "" });

describe("entry schema", () => {
  it("requires at least two lines and a description", () => {
    const result = entrySchema.safeParse({ date: "2026-05-01", description: " ", lines: [line("1", "5", "")] });
    expect(result.success).toBe(false);
  });

  it("accepts a balanced two-line entry", () => {
    const values = { date: "2026-05-01", description: "فروش", lines: [line("1", "1000", ""), line("2", "", "1000")] };
    expect(entrySchema.safeParse(values).success).toBe(true);
    expect(columnTotal(values.lines, "debit")).toBe(columnTotal(values.lines, "credit"));
  });

  it("builds a numeric payload with empty amounts as zero", () => {
    const payload = entryPayload({ date: "2026-05-01", description: "x", lines: [line("1", "70", ""), line("2", "", "70")] });
    expect(payload.lines).toEqual([
      { account: 1, debit: 70, credit: 0, description: "" },
      { account: 2, debit: 0, credit: 70, description: "" },
    ]);
  });
});
