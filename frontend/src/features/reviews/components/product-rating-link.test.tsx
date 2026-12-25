import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { ProductRatingLink } from "./product-rating-link";

const summary = { average: 4.5, count: 2 } as Parameters<typeof ProductRatingLink>[0]["summary"];

it("links to the reviews with the average, and shows nothing before the first review", () => {
  const { container, rerender } = render(<ProductRatingLink summary={summary} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "#reviews");
  rerender(<ProductRatingLink summary={{ ...summary, count: 0 }} />);
  expect(container).toBeEmptyDOMElement();
});
