import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { InstallmentLine, InstallmentNote } from "@/features/catalog/components/installment-note";

const offers = [
  { gateway: "سلام‌پی", kind: "salampay", down_payment: 1000, monthly: 1000, months: 3, total: 4000 },
  { gateway: "دیجی‌پی", kind: "digipay", down_payment: 1100, monthly: 900, months: 4, total: 4700 },
];

it("lists what is paid now and every month for each gateway", () => {
  render(<InstallmentNote offers={offers} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByText("۳ قسط ماهانه، هر ماه")).toBeInTheDocument();
  expect(screen.getByText("۱٬۱۰۰ تومان")).toBeInTheDocument();
});

it("shows the lowest month on cards and nothing without offers", () => {
  const { container, rerender } = render(<InstallmentLine offers={offers} />);
  expect(container).toHaveTextContent("اقساطی از ماهی ۹۰۰ تومان");
  rerender(<InstallmentLine offers={[]} />);
  expect(container).toBeEmptyDOMElement();
});
