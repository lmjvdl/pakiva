import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { GatewayPicker } from "./gateway-picker";

const requestJson = vi.fn();
vi.mock("@/lib/api/client", () => ({ requestJson: (options: unknown) => requestJson(options) }));

const zibal = { id: 3, kind: "zibal", title: "زیبال", is_default: true, icon: null, fee_percent: "0.00" };
const digipay = { id: 2, kind: "digipay", title: "دیجی‌پی", is_default: false, icon: null, fee_percent: "9.00" };

describe("GatewayPicker", () => {
  beforeEach(() => requestJson.mockReset());

  it("preselects the first (default) gateway and lets the customer switch", async () => {
    requestJson.mockResolvedValue({ ok: true, message: "", data: [zibal, digipay] });
    const onSelect = vi.fn();
    render(<GatewayPicker selectedId={3} onSelect={onSelect} />);
    expect(await screen.findByText(strings.choosePaymentGateway)).toBeInTheDocument();
    expect(onSelect).toHaveBeenCalledWith(3);
    expect(screen.getByRole("radio", { name: "زیبال" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "دیجی‌پی" }));
    expect(onSelect).toHaveBeenLastCalledWith(2);
  });

  it("renders nothing when there is a single gateway", async () => {
    requestJson.mockResolvedValue({ ok: true, message: "", data: [zibal] });
    const { container } = render(<GatewayPicker selectedId={3} onSelect={vi.fn()} />);
    await vi.waitFor(() => expect(requestJson).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
