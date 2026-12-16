import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { ShippingOptions } from "./shipping-options";

const options = [
  { id: 1, title: "پست پیشتاز", amount: 400000, pay_on_delivery: false, needs_coordination: false, note: "" },
  { id: 2, title: "تیپاکس", amount: 0, pay_on_delivery: false, needs_coordination: false, note: "" },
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

  it("shows the note of the selected method and a label instead of an amount for freight and pay on delivery", () => {
    const methods = [
      { id: 3, title: "باربری", amount: 0, pay_on_delivery: false, needs_coordination: true, note: "با ما تماس بگیرید." },
      { id: 4, title: "تیپاکس پس‌کرایه", amount: 0, pay_on_delivery: true, needs_coordination: false, note: "کرایه موقع تحویل." },
    ];
    render(<ShippingOptions options={methods} selectedId={3} onSelect={() => undefined} />);
    expect(screen.getByText("با ما تماس بگیرید.")).toBeInTheDocument();
    expect(screen.queryByText("کرایه موقع تحویل.")).not.toBeInTheDocument();
    expect(screen.getByText(strings.shippingCoordinated)).toBeInTheDocument();
    expect(screen.getByText(strings.payOnDelivery)).toBeInTheDocument();
  });
});
