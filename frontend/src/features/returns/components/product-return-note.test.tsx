import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { ProductReturnNote } from "@/features/returns/components/product-return-note";

it("shows the return window for a returnable product", () => {
  render(<ProductReturnNote enabled returnable windowDays={7} />);
  expect(screen.getByRole("link")).toHaveTextContent("۷ روز مهلت بازگشت کالا");
});

it("says so when the product cannot be returned", () => {
  render(<ProductReturnNote enabled returnable={false} windowDays={7} />);
  expect(screen.getByRole("link")).toHaveTextContent("مشمول مرجوعی نمی‌شود");
});

it("hides when the store turned returns off", () => {
  const { container } = render(<ProductReturnNote enabled={false} returnable windowDays={7} />);
  expect(container).toBeEmptyDOMElement();
});
