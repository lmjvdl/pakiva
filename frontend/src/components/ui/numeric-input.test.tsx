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
