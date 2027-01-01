import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { FacetFilters } from "./facet-filters";

const facets = {
  price: { min: 1000, max: 9000 },
  brands: Array.from({ length: 10 }, (_, index) => ({ id: index, name: `برند ${index}`, slug: `b${index}`, icon: null, count: index })),
  colors: [{ id: 4, name: "مشکی", hex_code: "", count: 1 }],
  attributes: [{ slug: "net", name: "شبکه", kind: "choice" as const, unit: "", options: [{ value: "5G", count: 3 }] }],
};

it("reports each choice and disables values no product has left", () => {
  const onChange = vi.fn();
  render(<FacetFilters facets={facets} values={{ brand: "b1" }} onChange={onChange} />);
  fireEvent.click(screen.getByLabelText(/برند 2/));
  expect(onChange).toHaveBeenCalledWith({ brand: "b1,b2" });
  fireEvent.click(screen.getByLabelText(/5G/));
  expect(onChange).toHaveBeenCalledWith({ "attr.net": "5G" });
  expect(screen.getByLabelText(/برند 0/)).toBeDisabled();
});

it("searches inside a long list and hides filters the page already fixes", () => {
  const { rerender } = render(<FacetFilters facets={facets} values={{}} onChange={vi.fn()} />);
  fireEvent.change(screen.getByRole("searchbox", { name: "جستجو در برند" }), { target: { value: "7" } });
  expect(screen.getByLabelText(/برند 7/)).toBeInTheDocument();
  expect(screen.queryByLabelText(/برند 2/)).not.toBeInTheDocument();
  rerender(<FacetFilters facets={facets} values={{}} onChange={vi.fn()} hidden={["brand", "has_discount"]} />);
  expect(screen.queryByLabelText(/برند 7/)).not.toBeInTheDocument();
  expect(screen.queryByLabelText("فقط کالاهای تخفیف‌دار")).not.toBeInTheDocument();
});
