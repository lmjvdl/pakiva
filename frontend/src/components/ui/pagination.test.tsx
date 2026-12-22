import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Pagination } from "./pagination";

describe("Pagination", () => {
  it("renders nothing for a single page", () => {
    const { container } = render(<Pagination page={1} totalPages={1} basePath="/search" params={{}} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("links pages while preserving params", () => {
    render(<Pagination page={2} totalPages={5} basePath="/search" params={{ search: "x" }} />);
    expect(screen.getByLabelText("صفحه بعد")).toHaveAttribute("href", "/search?search=x&page=3");
    expect(screen.getByLabelText("صفحه قبل")).toHaveAttribute("href", "/search?search=x");
  });
  it("shows the first and last pages with an ellipsis between them", () => {
    render(<Pagination page={1} totalPages={20} basePath="/products" params={{}} />);
    expect(screen.getAllByText("…").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "۲۰" })[0]).toHaveAttribute("href", "/products?page=20");
    expect(screen.getAllByRole("link", { name: "۱" })[0]).toHaveAttribute("aria-current", "page");
  });
});
