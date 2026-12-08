import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StarInput } from "./star-input";
import { StarRating, starFill } from "./star-rating";

describe("StarRating", () => {
  it("computes the filled share per star", () => {
    expect([1, 2, 3, 4, 5].map((i) => starFill(3.5, i))).toEqual([1, 1, 1, 0.5, 0]);
    expect(starFill(0, 1)).toBe(0);
  });
  it("exposes the score to screen readers", () => {
    render(<StarRating value={4.5} />);
    expect(screen.getByRole("img")).toHaveAttribute("aria-label", expect.stringContaining("۴.۵"));
  });
});

describe("StarInput", () => {
  it("selects with click and moves with arrow keys", async () => {
    const onChange = vi.fn();
    render(<StarInput label="امتیاز" value={3} onChange={onChange} />);
    await userEvent.click(screen.getAllByRole("radio")[4]!);
    expect(onChange).toHaveBeenLastCalledWith(5);
    screen.getAllByRole("radio")[2]!.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith(4);
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(2);
  });
});
