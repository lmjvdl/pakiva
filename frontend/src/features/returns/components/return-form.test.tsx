import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Order } from "@/features/orders/schemas";
import { ReturnForm } from "@/features/returns/components/return-form";
import type { ReturnPolicy } from "@/features/returns/schemas";

const { requestJson, replace } = vi.hoisted(() => ({ requestJson: vi.fn(), replace: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ requestJson, notify: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/components/ui/media-image", () => ({ MediaImage: () => null }));

const order = {
  number: "PK1", receiver_name: "علی",
  items: [{ id: 5, title: "یخچال", image: null, unit_price: 80000, returnable_quantity: 1 }],
} as unknown as Order;
const policy: ReturnPolicy = {
  is_enabled: true, window_days: 7, refund_shipping_on_store_fault: true, terms: "", instructions: "",
  reasons: [{ id: 3, title: "منصرف شدم", requires_photo: false }],
};

describe("ReturnForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects a submit with no line chosen", async () => {
    render(<ReturnForm order={{ ...order, items: [{ ...order.items[0]!, returnable_quantity: 2 }, { ...order.items[0]!, id: 6, returnable_quantity: 1 }] } as Order} policy={policy} />);
    await userEvent.click(screen.getByRole("button", { name: "ثبت درخواست مرجوعی" }));
    expect(await screen.findByText("حداقل یک کالا را انتخاب کنید.")).toBeInTheDocument();
    expect(requestJson).not.toHaveBeenCalled();
  });

  it("asks for a reason on the selected line", async () => {
    render(<ReturnForm order={order} policy={policy} />);
    await userEvent.click(screen.getByRole("button", { name: "ثبت درخواست مرجوعی" }));
    expect(await screen.findByText("دلیل مرجوعی را انتخاب کنید.")).toBeInTheDocument();
  });

  it("blocks an invalid IBAN before calling the server", async () => {
    render(<ReturnForm order={order} policy={policy} />);
    await userEvent.type(screen.getByLabelText(/شماره شبا/), "IR12");
    await userEvent.click(screen.getByRole("button", { name: "ثبت درخواست مرجوعی" }));
    expect(await screen.findByText("شماره شبا نامعتبر است.")).toBeInTheDocument();
    await waitFor(() => expect(requestJson).not.toHaveBeenCalled());
  });
});
