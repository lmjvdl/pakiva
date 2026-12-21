import { describe, expect, it } from "vitest";

import { splitSerials } from "@/features/inventory/lib/schemas";
import { unitActions } from "@/features/inventory/lib/unit-config";

describe("serial helpers", () => {
  it("splits serials one per line and drops blanks", () => {
    expect(splitSerials(" A1 \n\n B2\n")).toEqual(["A1", "B2"]);
  });

  it("offers no actions for written-off units", () => {
    expect(unitActions.written_off).toBeUndefined();
    expect((unitActions.defective ?? []).map((a) => a.path)).toEqual(["repair", "write-off"]);
  });
});
