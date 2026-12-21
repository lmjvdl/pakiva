import { expect, it } from "vitest";

import { categoryTrail } from "./category-trail";

const tree = [
  { id: 1, name: "لوازم آشپزخانه", children: [{ id: 2, name: "پخت‌وپز", children: [{ id: 3, name: "اجاق", children: [] }] }] },
  { id: 4, name: "سرمایشی", children: [] },
];

it("returns the names from the root to the node", () => {
  expect(categoryTrail(tree, 3)).toEqual(["لوازم آشپزخانه", "پخت‌وپز", "اجاق"]);
  expect(categoryTrail(tree, 4)).toEqual(["سرمایشی"]);
});

it("returns an empty trail for an unknown id", () => {
  expect(categoryTrail(tree, 99)).toEqual([]);
});
