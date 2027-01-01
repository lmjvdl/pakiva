import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { Sheet } from "./sheet";

// Both offsets at once let the stylesheet order decide, which kept the open panel below the screen.
it("carries exactly one vertical offset, so an open panel is on screen", () => {
  const { rerender } = render(<Sheet open onClose={vi.fn()} title="فیلترها">متن</Sheet>);
  const panel = screen.getByRole("dialog", { name: "فیلترها" });
  expect(panel).toHaveClass("translate-y-0");
  expect(panel).not.toHaveClass("translate-y-full");
  rerender(<Sheet open={false} onClose={vi.fn()} title="فیلترها">متن</Sheet>);
  expect(panel).toHaveClass("translate-y-full");
  expect(panel).not.toHaveClass("translate-y-0");
});
