import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { ProductShippingNote } from "./product-shipping-note";

it("shows the warranty and the freight explanation", () => {
  render(<ProductShippingNote product={{ warranty_info: "گارانتی ۲۴ ماهه شرکتی", special_shipping: { title: "باربری", note: "با ما تماس بگیرید.", needs_coordination: true } }} />);
  expect(screen.getByText("گارانتی ۲۴ ماهه شرکتی")).toBeInTheDocument();
  expect(screen.getByText("باربری")).toBeInTheDocument();
  expect(screen.getByText("با ما تماس بگیرید.")).toBeInTheDocument();
});

it("renders nothing for a default-shipping product without warranty text", () => {
  const { container } = render(<ProductShippingNote product={{ warranty_info: "", special_shipping: null }} />);
  expect(container).toBeEmptyDOMElement();
});
