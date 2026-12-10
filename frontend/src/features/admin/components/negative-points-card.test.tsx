import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NegativePointsCard } from "./negative-points-card";

describe("NegativePointsCard", () => {
  it("shows an empty state with no negative points", () => {
    render(<NegativePointsCard community={{ recent_negative_points: [] }} />);
    expect(screen.getByText("هنوز نکته‌ی منفی‌ای در دیدگاه‌ها ثبت نشده است.")).toBeInTheDocument();
  });
  it("lists each review's product, rating and cons", () => {
    const community = {
      recent_negative_points: [
        { review_id: 1, product: "یخچال ساید", product_slug: "fridge", rating: 2, cons: ["صدای زیاد", "بسته‌بندی ضعیف"], created_at: "2026-01-01T00:00:00Z" },
      ],
    };
    render(<NegativePointsCard community={community} />);
    expect(screen.getByText("یخچال ساید")).toBeInTheDocument();
    expect(screen.getByText("صدای زیاد · بسته‌بندی ضعیف")).toBeInTheDocument();
  });
});
