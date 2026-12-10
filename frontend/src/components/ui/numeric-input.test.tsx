import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NumericInput } from "./numeric-input";

describe("NumericInput", () => {
  it("reports ASCII digits when Persian digits are typed", async () => {
    const onValueChange = vi.fn();
    render(<NumericInput aria-label="n" decimal value="" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByLabelText("n"), "۱٫۵");
    expect(onValueChange).toHaveBeenNthCalledWith(2, ".");
    expect(onValueChange).toHaveBeenNthCalledWith(1, "1");
  });
});

describe("NumericInput stepping", () => {
  it("steps with the arrow buttons and the keyboard", async () => {
    const onValueChange = vi.fn();
    render(<NumericInput aria-label="n" value="5" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "افزایش" }));
    expect(onValueChange).toHaveBeenLastCalledWith("6");
    await userEvent.click(screen.getByRole("button", { name: "کاهش" }));
    expect(onValueChange).toHaveBeenLastCalledWith("4");
    screen.getByLabelText("n").focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith("6");
    await userEvent.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith("4");
  });

  it("hides the arrows when read-only", () => {
    render(<NumericInput aria-label="n" value="5" readOnly onValueChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "افزایش" })).toBeNull();
  });
});
