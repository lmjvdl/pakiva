import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { ScrollRow } from "@/features/catalog/components/scroll-row";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

describe("ScrollRow", () => {
  it("renders a labelled region with its children and both arrow buttons", () => {
    render(
      <ScrollRow label="زیردسته‌ها">
        <span>item</span>
      </ScrollRow>,
    );
    expect(screen.getByRole("region", { name: "زیردسته‌ها" })).toBeTruthy();
    expect(screen.getByText("item")).toBeTruthy();
    expect(screen.getAllByRole("button", { hidden: true })).toHaveLength(2);
  });
});
