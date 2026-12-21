import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { strings } from "@/lib/strings";
import { DiscountCodeField } from "./discount-code-field";

const requestJson = vi.fn();
const notify = vi.fn();
vi.mock("@/lib/api/client", () => ({ requestJson: (options: unknown) => requestJson(options), notify: (result: unknown) => notify(result) }));

describe("DiscountCodeField", () => {
  beforeEach(() => {
    requestJson.mockReset();
    notify.mockReset();
  });

  it("checks the code against the items total and reports the applied code", async () => {
    requestJson.mockResolvedValue({ ok: true, message: "کد تخفیف اعمال شد.", data: { code: "OFF10", discount_amount: 5000 } });
    const onChange = vi.fn();
    render(<DiscountCodeField itemsTotal={50000} code="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(strings.discountCode), { target: { value: "off10" } });
    fireEvent.click(screen.getByRole("button", { name: strings.applyDiscountCode }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("OFF10"));
    expect(requestJson.mock.lastCall?.[0]).toMatchObject({ path: "/marketing/discount/check/", body: { code: "off10", items_total: 50000 } });
    expect(notify).toHaveBeenCalled();
  });

  it("keeps the code unapplied when the backend rejects it", async () => {
    requestJson.mockResolvedValue({ ok: false, message: "کد تخفیف نامعتبر است.", status: 400 });
    const onChange = vi.fn();
    render(<DiscountCodeField itemsTotal={50000} code="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(strings.discountCode), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: strings.applyDiscountCode }));
    await waitFor(() => expect(notify).toHaveBeenCalled());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows the applied code and removes it", () => {
    const onChange = vi.fn();
    render(<DiscountCodeField itemsTotal={50000} code="OFF10" onChange={onChange} />);
    expect(screen.getByText("OFF10")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: strings.removeDiscountCode }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
