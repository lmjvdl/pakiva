import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DiscountTimer, formatTimeLeft } from "./discount-timer";

describe("formatTimeLeft", () => {
  it("formats a clock in Persian digits", () => {
    expect(formatTimeLeft(3_723_000)).toBe("۰۱:۰۲:۰۳");
  });
  it("prefixes whole days", () => {
    expect(formatTimeLeft(2 * 86_400_000 + 1000)).toBe("۲ روز و ۰۰:۰۰:۰۱");
  });
});

describe("DiscountTimer", () => {
  it("renders nothing once the discount has ended", () => {
    render(<DiscountTimer endsAt={new Date(Date.now() - 1000).toISOString()} />);
    expect(screen.queryByRole("timer")).toBeNull();
  });
});
