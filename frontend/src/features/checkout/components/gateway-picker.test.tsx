import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { GatewayPicker } from "./gateway-picker";

const bank = { id: 3, kind: "zibal", title: "کارت بانکی", is_default: true, icon: null, fee_percent: "0.00", fee: 0, total: 1000, description: "پرداخت با همه‌ی کارت‌ها", details: "سفارش همان لحظه ثبت می‌شود.\n\nپرداخت یک‌جا", fee_note: "" };
const digipay = { id: 2, kind: "digipay", title: "دیجی‌پی", is_default: false, icon: null, fee_percent: "9.00", fee: 90, total: 1090, description: "اعتباری و اقساطی", details: "", fee_note: "دیجی‌پی از فروشگاه کارمزد می‌گیرد." };

describe("GatewayPicker", () => {
  it("shows every method with its description and commission before it is chosen", () => {
    render(<GatewayPicker gateways={[bank, digipay]} selectedId={3} pending={false} onSelect={vi.fn()} />);
    expect(screen.getByRole("radio", { name: bank.title })).toBeChecked();
    expect(screen.getByText(digipay.description)).toBeInTheDocument();
    expect(screen.getByText(strings.gatewayNoFee)).toBeInTheDocument();
    expect(screen.getByText(strings.gatewayFeeBadge("۹۰ تومان"))).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText(digipay.fee_note)).not.toBeInTheDocument();
  });

  it("explains the commission of the chosen method and offers the free one", () => {
    const onSelect = vi.fn();
    render(<GatewayPicker gateways={[bank, digipay]} selectedId={2} pending={false} onSelect={onSelect} />);
    expect(screen.getByText(digipay.fee_note)).toBeInTheDocument();
    expect(screen.getByText("۱٬۰۹۰ تومان")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: strings.gatewayAvoidFee(bank.title) }));
    expect(onSelect).toHaveBeenLastCalledWith(3);
  });

  it("falls back to a general reason and hides the switch when every method has a commission", () => {
    render(<GatewayPicker gateways={[{ ...digipay, fee_note: "" }]} selectedId={2} pending={false} onSelect={vi.fn()} />);
    expect(screen.getByText(strings.gatewayFeeNote)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders nothing without methods", () => {
    const { container } = render(<GatewayPicker gateways={[]} selectedId={null} pending={false} onSelect={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
