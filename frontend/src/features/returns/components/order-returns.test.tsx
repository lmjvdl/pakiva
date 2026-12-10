import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OrderReturns } from "@/features/returns/components/order-returns";
import type { Order } from "@/features/orders/schemas";

const base = {
  number: "PK1", status: "delivered",
  return_info: { eligible: true, message: "می‌توانید درخواست ثبت کنید.", deadline: "2026-12-20T10:00:00Z", window_days: 7 },
  returns: [],
} as unknown as Order;

describe("OrderReturns", () => {
  it("offers the request button while the order is eligible", () => {
    render(<OrderReturns order={base} />);
    expect(screen.getByRole("link", { name: "ثبت درخواست مرجوعی" })).toHaveAttribute("href", "/orders/PK1/return");
  });

  it("explains why returning is not possible and hides the button", () => {
    const order = { ...base, return_info: { ...base.return_info, eligible: false, message: "مهلت مرجوعی این سفارش به پایان رسیده است." } };
    render(<OrderReturns order={order} />);
    expect(screen.getByText(/مهلت مرجوعی این سفارش/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "ثبت درخواست مرجوعی" })).toBeNull();
  });

  it("lists the requests already opened with links", () => {
    const order = { ...base, returns: [{ number: "RT1", status: "approved", status_label: "تأییدشده", created_at: "2026-12-10T10:00:00Z" }] } as unknown as Order;
    render(<OrderReturns order={order} />);
    expect(screen.getByRole("link", { name: /RT1/ })).toHaveAttribute("href", "/returns/RT1");
  });

  it("renders nothing for an order that is not shipped and has no returns", () => {
    const { container } = render(<OrderReturns order={{ ...base, status: "paid" } as unknown as Order} />);
    expect(container).toBeEmptyDOMElement();
  });
});
