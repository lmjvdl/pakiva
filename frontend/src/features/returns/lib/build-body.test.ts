import { describe, expect, it } from "vitest";

import { buildReturnBody, needsPhoto } from "@/features/returns/lib/build-body";

const values = {
  lines: [
    { order_item: 1, selected: true, quantity: "2", reason: "5", note: "شکسته" },
    { order_item: 2, selected: false, quantity: "1", reason: "", note: "" },
  ],
  note: "سلام",
  refund_iban: "IR062960000000100324200001",
  refund_holder: "علی",
  owner_confirmed: true,
};

describe("buildReturnBody", () => {
  it("sends only selected lines with numeric ids and a normalized IBAN", () => {
    const photo = new File(["x"], "a.png", { type: "image/png" });
    const body = buildReturnBody("PK1", values, [photo]);
    expect(JSON.parse(String(body.get("items")))).toEqual([{ order_item: 1, quantity: 2, reason: 5, note: "شکسته" }]);
    expect(body.get("refund_iban")).toBe("IR062960000000100324200001");
    expect(body.getAll("photos")).toHaveLength(1);
    expect(body.get("order_number")).toBe("PK1");
  });
});

describe("needsPhoto", () => {
  it("is true only when a selected line uses a photo-requiring reason", () => {
    expect(needsPhoto(values, new Set(["5"]))).toBe(true);
    expect(needsPhoto(values, new Set(["9"]))).toBe(false);
    expect(needsPhoto({ lines: [{ ...values.lines[1]!, reason: "5" }] }, new Set(["5"]))).toBe(false);
  });
});
