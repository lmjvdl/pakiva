import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CancelOrder } from "@/features/orders/components/cancel-order";
import type { Order } from "@/features/orders/schemas";

const { requestJson, refresh } = vi.hoisted(() => ({ requestJson: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ requestJson, notify: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const order = (patch: Partial<Order>) => ({ number: "PK1", status: "processing", total: 5000, can_cancel: true, ...patch }) as Order;

describe("CancelOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestJson.mockResolvedValue({ ok: true, message: "", data: {} });
  });

  it("is not offered once the order was shipped", () => {
    render(<CancelOrder order={order({ status: "shipped", can_cancel: false })} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("needs a valid Sheba confirmed as the buyer's own before cancelling a paid order", async () => {
    const user = userEvent.setup();
    render(<CancelOrder order={order({})} />);
    await user.click(screen.getByRole("button", { name: "درخواست لغو سفارش" }));
    const submit = screen.getByRole("button", { name: "لغو سفارش و بازگشت وجه" });
    await user.type(screen.getByLabelText(/شماره شبا/), "IR820540102680020817909003");
    await user.click(submit);
    expect(await screen.findByText(/شماره شبا نامعتبر است/)).toBeInTheDocument();
    expect(screen.getByText(/به نام ثبت‌کننده‌ی سفارش است/)).toBeInTheDocument();
    expect(requestJson).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText(/شماره شبا/));
    await user.type(screen.getByLabelText(/شماره شبا/), "82 0540 1026 8002 0817 9090 02");
    expect(screen.getByText("بانک پارسیان")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/نام و نام خانوادگی/), "علی رضایی");
    await user.click(screen.getByRole("checkbox"));
    await user.click(submit);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(requestJson.mock.calls[0]?.[0]).toMatchObject({
      method: "POST", path: "/shop/orders/PK1/cancel/", body: { refund_iban: "IR820540102680020817909002", refund_holder: "علی رضایی", owner_confirmed: true, reason: "" },
    });
  });

  it("cancels an unpaid order without asking for an account", async () => {
    const user = userEvent.setup();
    render(<CancelOrder order={order({ status: "pending_payment" })} />);
    await user.click(screen.getByRole("button", { name: "درخواست لغو سفارش" }));
    expect(screen.queryByLabelText(/شماره شبا/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "لغو سفارش" }));
    await waitFor(() => expect(requestJson).toHaveBeenCalled());
  });
});
