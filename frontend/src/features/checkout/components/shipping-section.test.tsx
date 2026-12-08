import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { ShippingSection, type ShippingState } from "./shipping-section";

const handlers = () => ({ onSelect: vi.fn(), onRetry: vi.fn(), onChooseFallback: vi.fn(), onBackToCarrier: vi.fn() });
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
    const props = setup({ kind: "ready", options, selectedId: 1, payOnDelivery: false, note: null });
    expect(screen.getByRole("radio", { name: /پست/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /چاپار/ }));
    expect(props.onSelect).toHaveBeenCalledWith(2);
  });

  it("confirms the pay-on-delivery choice and lets the customer go back to the carrier price", () => {
    const props = setup({ kind: "ready", options: [], selectedId: null, payOnDelivery: true, note: fallback.note });
    expect(screen.getByText(fallback.note)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: strings.shippingBackToCarrier }));
    expect(props.onBackToCarrier).toHaveBeenCalledOnce();
  });
});
