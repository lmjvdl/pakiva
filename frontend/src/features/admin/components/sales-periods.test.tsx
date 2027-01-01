import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { SalesPeriods } from "./sales-periods";

const row = (start: string, revenue: number, profit: number) => ({ start, label: start, revenue, profit, cost: revenue - profit, discount: 0, margin: 10, orders: revenue ? 1 : 0, units: revenue ? 1 : 0 });
const rows = [row("2026-01-01", 500, 50), row("2026-01-02", 0, 0), row("2026-01-03", 100, -20)];
const labels = () => screen.getAllByRole("listitem").map((item) => item.textContent?.slice(0, 10));

it("lists only periods with sales, newest first, and can rank them", () => {
  render(<SalesPeriods rows={rows} />);
  expect(labels()).toEqual(["2026-01-03", "2026-01-01"]);
  expect(screen.getByText("۱ بازه بدون فروش")).toBeInTheDocument();
  expect(screen.getByText(/زیان ۲۰ تومان/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "بیشترین فروش" }));
  expect(labels()).toEqual(["2026-01-01", "2026-01-03"]);
});

it("says so when nothing was sold", () => {
  render(<SalesPeriods rows={[row("2026-01-02", 0, 0)]} />);
  expect(screen.getByText("در این بازه فروشی ثبت نشده است.")).toBeInTheDocument();
});
