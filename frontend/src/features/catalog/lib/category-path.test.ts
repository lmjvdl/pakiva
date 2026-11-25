import { describe, expect, it } from "vitest";

import type { CategoryNode } from "@/features/catalog/schemas";
import { findCategoryPath } from "./category-path";

const node = (slug: string, children: CategoryNode[] = []): CategoryNode => ({
  id: slug.length, name: slug, slug, icon: null, image: null, depth: 0, children,
});

describe("findCategoryPath", () => {
  const tree = [node("a", [node("b", [node("c")])]), node("d")];
  it("returns the chain from root to target at any depth", () => {
    expect(findCategoryPath(tree, "c")?.map((n) => n.slug)).toEqual(["a", "b", "c"]);
  });
  it("returns null when missing", () => {
    expect(findCategoryPath(tree, "zzz")).toBeNull();
  });
});
