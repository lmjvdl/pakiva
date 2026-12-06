import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ShippingOptions } from "./shipping-options";

const options = [
  { id: 1, title: "پست پیشتاز", amount: 400000 },
  { id: 2, title: "تیپاکس", amount: 0 },
];

describe("ShippingOptions", () => {
  it("marks the selected option and reports a new choice", () => {
    const onSelect = vi.fn();
    render(<ShippingOptions options={options} selectedId={1} onSelect={onSelect} />);
    expect(screen.getByRole("radio", { name: /پست پیشتاز/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /تیپاکس/ }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("shows free shipping for a zero amount", () => {
    render(<ShippingOptions options={options} selectedId={1} onSelect={() => undefined} />);
    expect(screen.getByText("رایگان")).toBeInTheDocument();
  });
});
