import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { ShippingSection, type ShippingState } from "./shipping-section";

const handlers = () => ({ onSelect: vi.fn(), onRetry: vi.fn(), pickupConfirmed: false, onConfirmPickup: vi.fn() });
const method = { pay_on_delivery: false, needs_coordination: false, note: "" };

function setup(state: ShippingState) {
  const props = handlers();
  render(<ShippingSection state={state} {...props} />);
  return props;
}

describe("ShippingSection", () => {
  it("explains the wait and reassures the customer only when it takes long", () => {
    const { unmount } = render(<ShippingSection state={{ kind: "loading", slow: false }} {...handlers()} />);
    expect(screen.getByRole("status")).toHaveTextContent(strings.shippingLoadingTitle);
    expect(screen.queryByText(strings.shippingSlowHint)).not.toBeInTheDocument();
    unmount();
    render(<ShippingSection state={{ kind: "loading", slow: true }} {...handlers()} />);
    expect(screen.getByText(strings.shippingSlowHint)).toBeInTheDocument();
  });

  it("offers retry when the carrier does not answer", () => {
    const props = setup({ kind: "unavailable", message: "پست جواب نداد." });
    expect(screen.getByRole("alert")).toHaveTextContent("پست جواب نداد.");
    fireEvent.click(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it("shows a retry for a failed request", () => {
    const props = setup({ kind: "failed", message: "ارتباط با سرور برقرار نشد." });
    expect(screen.getByText(strings.shippingFailedTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it("lists the quoted methods and reports a choice", () => {
    const options = [{ id: 1, title: "پست", amount: 100000, ...method }, { id: 2, title: "چاپار", amount: 300000, ...method }];
    const props = setup({ kind: "ready", options, selectedId: 1, pickup: null });
    expect(screen.getByRole("radio", { name: /پست/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /چاپار/ }));
    expect(props.onSelect).toHaveBeenCalledWith(2);
  });

  it("shows the store address and hours for pickup and reports the confirmation", () => {
    const pickup = { address: "تهران، خیابان ولیعصر", hours: [{ from: "09:00", to: "14:00" }, { from: "16:00", to: "21:00" }], note: "بدون هزینه‌ی ارسال.", confirm_label: "مطمئنم که می‌توانم بیایم." };
    const props = setup({ kind: "ready", options: [{ id: 5, title: "تحویل حضوری", amount: 0, ...method }], selectedId: 5, pickup });
    expect(screen.getByText("تهران، خیابان ولیعصر")).toBeInTheDocument();
    expect(screen.getByText("از ۰۹:۰۰ تا ۱۴:۰۰")).toBeInTheDocument();
    expect(screen.getByText("از ۱۶:۰۰ تا ۲۱:۰۰")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: pickup.confirm_label }));
    expect(props.onConfirmPickup).toHaveBeenCalledWith(true);
  });
});
