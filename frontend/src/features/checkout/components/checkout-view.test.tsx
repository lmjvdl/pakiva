import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { CheckoutView } from "./checkout-view";

const requestJson = vi.fn();
vi.mock("@/lib/api/client", () => ({ requestJson: (options: unknown) => requestJson(options), notify: vi.fn() }));
vi.mock("@/lib/analytics/events", () => ({ ANALYTICS_CURRENCY: "IRR", track: vi.fn() }));
vi.mock("@/features/cart/components/cart-provider", () => ({
  useCart: () => ({ cart: { items_count: 1, items_total: 1000, insurance_total: 0, total: 1000, items: [] }, loading: false, reload: vi.fn() }),
}));
vi.mock("@/features/checkout/components/address-form", () => ({ AddressForm: () => null }));

const address = { id: 1, title: "خانه", receiver_name: "علی", receiver_mobile: "09120000000", province: 1, province_name: "تهران", city: 1, city_name: "تهران", postal_code: "1234567890", address_line: "خیابان ولیعصر پلاک یک", is_default: true, is_locked: false };
const method = { pay_on_delivery: false, needs_coordination: false, note: "" };
const tipax = { id: 9, title: "تیپاکس پس‌کرایه", amount: 0, pay_on_delivery: true, needs_coordination: false, note: "کرایه موقع تحویل به پیک پرداخت می‌شود." };

const priced = (total: number) => [
  { id: 3, kind: "zibal", title: "کارت بانکی", is_default: true, icon: null, fee_percent: "0.00", fee: 0, total, description: "", details: "", fee_note: "" },
  { id: 2, kind: "digipay", title: "دیجی‌پی", is_default: false, icon: null, fee_percent: "9.00", fee: 90, total: total + 90, description: "", details: "", fee_note: "" },
];
const base = { items_total: 1000, insurance_total: 0, shipping_options: [], shipping_message: null, shipping_needs_coordination: false, shipping_unavailable: false, shipping_pay_on_delivery: false, shipping_cost: null, shipping_provider: null, shipping_provider_id: null, discount_code: "", discount_amount: 0, pickup: null, gateways: priced(1000), total: 1000 };
const ready = { ...base, shipping_cost: 500, shipping_provider: "پست", shipping_provider_id: 1, shipping_options: [{ id: 1, title: "پست", amount: 500, ...method }], gateways: priced(1500), total: 1500 };
const pickupInfo = { address: "تهران، خیابان ولیعصر", hours: [{ from: "09:00", to: "14:00" }], note: "بدون هزینه‌ی ارسال.", confirm_label: "مطمئنم که می‌توانم بیایم." };
const pickupQuote = { ...base, shipping_cost: 0, shipping_provider: "تحویل حضوری", shipping_provider_id: 5, shipping_options: [{ id: 5, title: "تحویل حضوری", amount: 0, ...method }], pickup: pickupInfo, total: 1000 };
const unavailable = { ...base, shipping_unavailable: true, shipping_message: "پست جواب نداد." };
const onDelivery = { ...base, shipping_cost: 0, shipping_provider: tipax.title, shipping_provider_id: 9, shipping_pay_on_delivery: true, shipping_options: [{ id: 1, title: "پست", amount: 500, ...method }, tipax], shipping_message: tipax.note };

const ok = (data: unknown) => ({ ok: true, message: "", data });

function answerQuotes(...quotes: unknown[]) {
  requestJson.mockImplementation(({ path }: { path: string }) => Promise.resolve(path.includes("quote") ? ok(quotes.shift()) : ok({ order_number: "PK1", payment_url: "https://pay.test" })));
}
const quoteBodies = () => requestJson.mock.calls.map(([options]) => options).filter((options: { path: string }) => options.path.includes("quote")).map((options: { body: unknown }) => options.body);

describe("CheckoutView shipping flow", () => {
  beforeEach(() => {
    requestJson.mockReset();
    Object.defineProperty(window, "location", { value: { assign: vi.fn(), href: "http://localhost/checkout" }, writable: true });
  });

  it("waits with an explanation, then shows the methods and allows payment", async () => {
    answerQuotes(ready);
    render(<CheckoutView initialAddresses={[address]} />);
    expect(screen.getByRole("status")).toHaveTextContent(strings.shippingLoadingTitle);
    expect(await screen.findByRole("radio", { name: /پست/ })).toBeChecked();
    expect(screen.getByRole("button", { name: strings.payNow })).toBeEnabled();
  });

  it("blocks payment and offers retry when the carrier does not answer, then recovers", async () => {
    answerQuotes(unavailable, ready);
    render(<CheckoutView initialAddresses={[address]} />);
    expect(await screen.findByText("پست جواب نداد.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: strings.payNow })).toBeDisabled();
    expect(screen.getByText(strings.shippingRequiredHint)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(strings.shippingRetry) }));
    expect(await screen.findByRole("radio", { name: /پست/ })).toBeChecked();
    expect(screen.getByRole("button", { name: strings.payNow })).toBeEnabled();
    expect(quoteBodies()).toHaveLength(2);
  });

  it("lets the customer pick pay-on-delivery, shows its note, and pays with that method", async () => {
    answerQuotes({ ...onDelivery, shipping_provider_id: 1, shipping_pay_on_delivery: false, shipping_cost: 500, total: 1500 }, onDelivery);
    render(<CheckoutView initialAddresses={[address]} />);
    fireEvent.click(await screen.findByRole("radio", { name: /تیپاکس پس‌کرایه/ }));
    expect(await screen.findByText(tipax.note)).toBeInTheDocument();
    expect(quoteBodies()[1]).toEqual({ address_id: 1, shipping_provider_id: 9 });
    fireEvent.click(screen.getByRole("button", { name: strings.payNow }));
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("https://pay.test"));
    expect(requestJson.mock.calls.at(-1)?.[0].body).toEqual({ address_id: 1, shipping_provider_id: 9, gateway_id: 3 });
  });

  it("shows a retry when the request itself fails", async () => {
    requestJson.mockResolvedValueOnce({ ok: false, message: "ارتباط با سرور برقرار نشد.", errors: null, status: 0 });
    render(<CheckoutView initialAddresses={[address]} />);
    expect(await screen.findByText("ارتباط با سرور برقرار نشد.")).toBeInTheDocument();
    expect(screen.getByText(strings.shippingFailedTitle)).toBeInTheDocument();
  });

  it("requires the pickup confirmation before paying and sends it with the order", async () => {
    answerQuotes(pickupQuote);
    render(<CheckoutView initialAddresses={[address]} />);
    expect(await screen.findByText(pickupInfo.address)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: strings.payNow })).toBeDisabled();
    expect(screen.getByText(strings.pickupConfirmRequired)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: pickupInfo.confirm_label }));
    fireEvent.click(screen.getByRole("button", { name: strings.payNow }));
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("https://pay.test"));
    expect(requestJson.mock.calls.at(-1)?.[0].body).toEqual({ address_id: 1, shipping_provider_id: 5, pickup_confirmed: true, gateway_id: 3 });
  });

  it("updates the total at once for the chosen payment method and pays with it", async () => {
    answerQuotes(ready);
    render(<CheckoutView initialAddresses={[address]} />);
    fireEvent.click(await screen.findByRole("radio", { name: "دیجی‌پی" }));
    expect(screen.getAllByText("۱٬۵۹۰ تومان").length).toBeGreaterThan(0);
    expect(quoteBodies()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: strings.payNow }));
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("https://pay.test"));
    expect(requestJson.mock.calls.at(-1)?.[0].body).toEqual({ address_id: 1, shipping_provider_id: 1, gateway_id: 2 });
  });
});
