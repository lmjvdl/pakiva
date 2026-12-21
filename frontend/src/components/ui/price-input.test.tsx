import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { PriceInput } from "./price-input";

function Harness({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <PriceInput aria-label="price" value={value} onValueChange={setValue} />
      <output data-testid="raw">{value}</output>
    </>
  );
}

describe("PriceInput", () => {
  it("groups digits while typing and reports raw digits", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("price"), "1250000");
    expect(screen.getByLabelText("price")).toHaveValue("1,250,000");
    expect(screen.getByTestId("raw")).toHaveTextContent("1250000");
  });

  it("accepts Persian digits and ignores letters", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText("price"), "۱۲۳۴a");
    expect(screen.getByLabelText("price")).toHaveValue("1,234");
  });

  it("shows an initial value grouped", () => {
    render(<Harness initial="9876543" />);
    expect(screen.getByLabelText("price")).toHaveValue("9,876,543");
  });

  it("keeps typing in the middle at the right place", async () => {
    render(<Harness initial="1234" />);
    const input = screen.getByLabelText("price") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(1, 1);
    await userEvent.keyboard("9");
    expect(input).toHaveValue("19,234");
  });
});

describe("PriceInput stepping", () => {
  it("steps by the default amount with arrows and keys", async () => {
    const onValueChange = vi.fn();
    render(<PriceInput stepper aria-label="p" value="5000" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "افزایش" }));
    expect(onValueChange).toHaveBeenLastCalledWith("6000");
    screen.getByLabelText("p").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith("4000");
  });

  it("shows no arrows by default", () => {
    render(<PriceInput aria-label="p" value="5000" onValueChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "افزایش" })).toBeNull();
  });
});
