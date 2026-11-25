import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Price } from "./price";

describe("Price", () => {
  it("shows original price and badge when discounted", () => {
    const { container } = render(<Price price={100000} finalPrice={80000} discountPercent={20} />);
    expect(container.querySelector(".line-through")).not.toBeNull();
    expect(screen.getByText("۲۰٪")).toBeInTheDocument();
  });
  it("shows only the final price without discount", () => {
    const { container } = render(<Price price={100000} finalPrice={100000} discountPercent={0} />);
    expect(container.querySelector(".line-through")).toBeNull();
  });
});
