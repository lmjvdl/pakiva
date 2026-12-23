import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { OrderCard } from "./order-card";
import type { Order } from "@/features/orders/schemas";

const line = (id: number, title: string, quantity = 1): Order["items"][number] => ({
  id, slug: `p${id}`, title, image: null, sku: "s", brand_name: "b", option_name: "", color_name: "", color_hex: "", quantity,
  original_price: 10, discount_percent: 0, unit_price: 10, insurance_cost: 0, line_total: 10 * quantity, is_returnable: true, returnable_quantity: 0,
});

const order = (items: Order["items"]): Order => ({
  number: "PK1", status: "paid", status_label: "پرداخت‌شده", status_message: "", receiver_name: "r", province: "p", city: "c", address_line: "a",
  items_total: 30, insurance_total: 0, discount_code: "", discount_amount: 0, shipping_is_pickup: false, pickup: null, shipping_cost: 0, shipping_provider: "", shipping_pay_on_delivery: false, shipping_needs_coordination: false, shipping_note: "", total: 30, tracking_code: "",
  paid_at: null, created_at: "2026-12-01T10:00:00Z", timeline: [], items,
  return_info: { eligible: false, message: "", deadline: null, window_days: 0 }, returns: [], can_cancel: false, cancellation: null,
});

it("links to the order and summarises its products", () => {
  render(<OrderCard order={order([line(1, "یخچال"), line(2, "جاروبرقی"), line(3, "مایکروویو")])} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/orders/PK1");
  expect(screen.getByText("یخچال و ۲ کالای دیگر")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
});

it("collapses extra photos into a +N tile", () => {
  const items = [1, 2, 3, 4, 5, 6].map((id) => line(id, `کالا ${id}`));
  render(<OrderCard order={order(items)} />);
  expect(screen.getByText("+۲")).toBeInTheDocument();
});
