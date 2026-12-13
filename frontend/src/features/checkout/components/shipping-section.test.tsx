import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { ShippingSection, type ShippingState } from "./shipping-section";

const handlers = () => ({ onSelect: vi.fn(), onRetry: vi.fn(), onChooseFallback: vi.fn(), onBackToCarrier: vi.fn(), pickupConfirmed: false, onConfirmPickup: vi.fn() });
const fallback = { id: 9, title: "تیپاکس - کرایه در مقصد", note: "کرایه موقع تحویل به پیک پرداخت می‌شود." };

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

  it("offers retry and the pay-on-delivery alternative when the carrier does not answer", () => {
    const props = setup({ kind: "unavailable", message: "پست جواب نداد.", fallback });
    expect(screen.getByRole("alert")).toHaveTextContent("پست جواب نداد.");
    expect(screen.getByText(fallback.note)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) }));
    expect(props.onRetry).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: strings.shippingUseFallback }));
    expect(props.onChooseFallback).toHaveBeenCalledWith(9);
  });

  it("still offers retry when there is no alternative method", () => {
    setup({ kind: "unavailable", message: "x", fallback: null });
    expect(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: strings.shippingUseFallback })).not.toBeInTheDocument();
  });

  it("shows a retry for a failed request", () => {
    const props = setup({ kind: "failed", message: "ارتباط با سرور برقرار نشد." });
    expect(screen.getByText(strings.shippingFailedTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it("lists the quoted methods and reports a choice", () => {
    const options = [{ id: 1, title: "پست", amount: 100000 }, { id: 2, title: "چاپار", amount: 300000 }];
    const props = setup({ kind: "ready", options, selectedId: 1, payOnDelivery: false, note: null, pickup: null });
    expect(screen.getByRole("radio", { name: /پست/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /چاپار/ }));
    expect(props.onSelect).toHaveBeenCalledWith(2);
  });

  it("confirms the pay-on-delivery choice and lets the customer go back to the carrier price", () => {
    const props = setup({ kind: "ready", options: [], selectedId: null, payOnDelivery: true, note: fallback.note, pickup: null });
    expect(screen.getByText(fallback.note)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: strings.shippingBackToCarrier }));
    expect(props.onBackToCarrier).toHaveBeenCalledOnce();
  });

  it("shows the store address and hours for pickup and reports the confirmation", () => {
    const pickup = { address: "تهران، خیابان ولیعصر", hours: [{ from: "09:00", to: "14:00" }, { from: "16:00", to: "21:00" }], note: "بدون هزینه‌ی ارسال.", confirm_label: "مطمئنم که می‌توانم بیایم." };
    const props = setup({ kind: "ready", options: [{ id: 5, title: "تحویل حضوری", amount: 0 }], selectedId: 5, payOnDelivery: false, note: null, pickup });
    expect(screen.getByText("تهران، خیابان ولیعصر")).toBeInTheDocument();
    expect(screen.getByText("از ۰۹:۰۰ تا ۱۴:۰۰")).toBeInTheDocument();
    expect(screen.getByText("از ۱۶:۰۰ تا ۲۱:۰۰")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: pickup.confirm_label }));
    expect(props.onConfirmPickup).toHaveBeenCalledWith(true);
  });
});
