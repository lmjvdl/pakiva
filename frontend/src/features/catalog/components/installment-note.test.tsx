import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { InstallmentLine, InstallmentNote } from "@/features/catalog/components/installment-note";

const offers = [
  { gateway: "سلام‌پی", kind: "salampay", icon: "", down_payment: 1000, monthly: 1000, months: 3, total: 4000 },
  { gateway: "دیجی‌پی", kind: "digipay", icon: "", down_payment: 1100, monthly: 900, months: 4, total: 4700 },
];

it("writes the amounts once and names every gateway beside its logo", () => {
  const { container } = render(<InstallmentNote offers={offers} />);
  expect(screen.getAllByText(/تومان/)).toHaveLength(2);
  expect(container).toHaveTextContent("اقساطی از ماهی ۹۰۰ تومان");
  expect(container).toHaveTextContent("۴ قسط ماهانه، پیش‌پرداخت ۱٬۱۰۰ تومان");
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["سلام‌پی", "دیجی‌پی"]);
  expect(container.querySelectorAll("img")).toHaveLength(2);
});

it("shows the lowest month on cards and nothing without offers", () => {
  const { container, rerender } = render(<InstallmentLine offers={offers} />);
  expect(container).toHaveTextContent("اقساطی از ماهی ۹۰۰ تومان");
  rerender(<InstallmentLine offers={[]} />);
  expect(container).toBeEmptyDOMElement();
  rerender(<InstallmentNote offers={[]} />);
  expect(container).toBeEmptyDOMElement();
});
