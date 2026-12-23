import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VariantsEditor } from "./variants-editor";

const { adminSubmit, adminList } = vi.hoisted(() => ({ adminSubmit: vi.fn(), adminList: vi.fn() }));
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminSubmit, adminList }));

const product = { id: 5, stock: 30, price: 1000, cost_price: 500, option_title: "", variants: [] };

describe("VariantsEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [{ id: 10, name: "آبی", hex_code: "#0000FF" }] } });
    adminSubmit.mockResolvedValue({ ok: true, data: {} });
  });

  it("divides a plain product by variety", async () => {
    const onSaved = vi.fn();
    render(<VariantsEditor productId="5" row={product} onSaved={onSaved} />);
    fireEvent.click(screen.getByRole("radio", { name: /^تنوعمدل/ }));
    const save = screen.getByRole("button", { name: "ذخیره‌ی تنوع و موجودی" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/این تنوع چیست/), { target: { value: "سایز" } });
    fireEvent.change(screen.getByLabelText("نام تنوع"), { target: { value: "سایز ۱۶" } });
    fireEvent.change(screen.getByLabelText("موجودی سایز ۱۶"), { target: { value: "30" } });
    fireEvent.click(save);
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(adminSubmit).toHaveBeenCalledWith("PATCH", "catalog/products/5/", { option_title: "سایز", variants: [{ option_name: "سایز ۱۶", color: null, stock: 30, price_delta: 0, cost_delta: 0 }] });
  });

  it("shows the server error beside its row", async () => {
    adminSubmit.mockResolvedValue({ ok: false, message: "", errors: { variants: [{}, { stock: ["نامعتبر"] }] } });
    const variants = [{ id: 1, option_name: "کوچک", color: null, stock: 1 }, { id: 2, option_name: "بزرگ", color: null, stock: 2 }];
    render(<VariantsEditor productId="5" row={{ ...product, variants }} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "ذخیره‌ی تنوع و موجودی" }));
    expect(await screen.findByText("نامعتبر")).toBeInTheDocument();
  });
});
