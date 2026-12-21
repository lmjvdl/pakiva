import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { OrderTimeline } from "@/features/orders/components/order-timeline";

const timeline = [{ status: "paid", label: "پرداخت‌شده", created_at: "2026-01-01T10:00:00Z" }];

it("shows every step of a shipped order", () => {
  render(<OrderTimeline order={{ status: "paid", timeline, shipping_is_pickup: false }} />);
  expect(screen.getByText("در حال بسته‌بندی")).toBeInTheDocument();
  expect(screen.getByText("ارسال‌شده")).toBeInTheDocument();
});

it("hides processing, packing and shipped for in-store pickup", () => {
  render(<OrderTimeline order={{ status: "paid", timeline, shipping_is_pickup: true }} />);
  expect(screen.getByText("تحویل‌شده")).toBeInTheDocument();
  for (const label of ["در حال پردازش", "در حال بسته‌بندی", "ارسال‌شده"]) expect(screen.queryByText(label)).not.toBeInTheDocument();
});
