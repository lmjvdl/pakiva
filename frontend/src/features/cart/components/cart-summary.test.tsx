import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { strings } from "@/lib/strings";
import { CartSummary } from "./cart-summary";

describe("CartSummary", () => {
  it("explains that shipping is calculated after choosing an address", () => {
    render(<CartSummary itemsTotal={100} insuranceTotal={0} total={100} />);
    expect(screen.getByText(strings.shippingAtCheckout)).toBeInTheDocument();
  });

  it("shows the quoted shipping cost once known", () => {
    render(<CartSummary itemsTotal={100} insuranceTotal={0} shippingCost={0} total={100} />);
    expect(screen.queryByText(strings.shippingAtCheckout)).not.toBeInTheDocument();
    expect(screen.getByText(strings.free)).toBeInTheDocument();
  });
});

describe("CartSummary discount row", () => {
  it("shows the discount only when there is one", () => {
    const { rerender } = render(<CartSummary itemsTotal={100000} insuranceTotal={0} total={100000} />);
    expect(screen.queryByText(strings.discountAmount)).toBeNull();
    rerender(<CartSummary itemsTotal={100000} insuranceTotal={0} discountAmount={10000} total={90000} />);
    expect(screen.getByText(strings.discountAmount)).toBeInTheDocument();
  });
});
