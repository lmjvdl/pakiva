import { describe, expect, it } from "vitest";

import { changeMode, copyGroup, draftProblem, groupsFrom, modeOf, newGroup, totalStock, variantsPayload } from "./variant-drafts";

const variant = (id: number, option_name: string, color: number | null, stock: number) => ({ id, option_name, color, stock, price_delta: 0, cost_delta: 0 });
const cases = { variants: [variant(1, "سایز ۱۶", 10, 3), variant(2, "سایز ۱۶", 11, 4), variant(3, "سایز ۱۷", 10, 5)] };
const colors = { variants: [variant(1, "", 10, 3), variant(2, "", 11, 4)] };
const names = (id: number) => (id === 10 ? "آبی" : "قرمز");

describe("variant drafts", () => {
  it("reads how a saved product is divided", () => {
    expect(modeOf(groupsFrom({}))).toBeNull();
    expect(modeOf(groupsFrom(colors))).toBe("color");
    expect(modeOf(groupsFrom(cases))).toBe("both");
    expect(modeOf(groupsFrom({ variants: [variant(1, "کوچک", null, 1)] }))).toBe("option");
  });

  it("sends back an untouched product unchanged, ids included", () => {
    expect(variantsPayload(groupsFrom(cases), "both")).toEqual(cases.variants);
    expect(variantsPayload(groupsFrom(colors), "color")).toEqual(colors.variants);
  });

  it("keeps ids and stock when a colored product gets varieties", () => {
    const groups = changeMode(groupsFrom(colors), "color", "both", names).map((group) => ({ ...group, name: " سایز ۱۶ " }));
    expect(variantsPayload(groups, "both")).toEqual([variant(1, "سایز ۱۶", 10, 3), variant(2, "سایز ۱۶", 11, 4)]);
  });

  it("never loses stock when the way of dividing changes", () => {
    const toOption = changeMode(groupsFrom(cases), "both", "option", names);
    const toColor = changeMode(groupsFrom(cases), "both", "color", names);
    expect(variantsPayload(toOption, "option")).toEqual([variant(1, "سایز ۱۶", null, 7), variant(3, "سایز ۱۷", null, 5)]);
    expect(variantsPayload(toColor, "color")).toEqual([variant(1, "", 10, 8), variant(2, "", 11, 4)]);
    expect(changeMode(groupsFrom(colors), "color", "option", names).map((group) => group.name)).toEqual(["آبی", "قرمز"]);
    expect([totalStock(toOption), totalStock(toColor)]).toEqual([12, 12]);
  });

  it("copies the colors of a variety without its stock or ids", () => {
    const [first] = groupsFrom(cases);
    expect(variantsPayload([{ ...copyGroup(first ?? newGroup()), name: "سایز ۱۸" }], "both").map(({ color, stock }) => [color, stock])).toEqual([[10, 0], [11, 0]]);
  });

  it("explains what is missing before saving", () => {
    expect(draftProblem([newGroup()], "option")).toContain("نام");
    expect(draftProblem([newGroup()], "color")).toContain("رنگ");
    expect(draftProblem([...groupsFrom(cases), ...groupsFrom(cases)], "both")).toContain("یکسان");
    expect(draftProblem(groupsFrom(cases), "both")).toBeNull();
  });
});
