import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { formatToman } from "@/lib/format";

import { ReceiptForm } from "./receipt-form";

const adminList = vi.fn();
const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));

const draft = {
  id: 9, number: "RC0000009", supplier: 3, supplier_name: "الف", invoice_number: "INV-1", note: "", status: "draft",
  lines: [{ id: 1, product: 5, variant: null, product_title: "یخچال", sku: "FR-1", color_name: "", variant_label: "", quantity: 4, unit_cost: 1000, line_total: 4000 }],
};

describe("ReceiptForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminList.mockResolvedValue({ ok: true, data: { count: 0, results: [] } });
    adminAction.mockResolvedValue({ ok: true, data: {}, message: "ثبت شد" });
  });

  it("will not save a receipt without a product, a quantity and a price", async () => {
    render(<ReceiptForm receipt={null} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "ثبت پیش‌نویس رسید" }));
    expect(await screen.findByText("کالا را انتخاب کنید.")).toBeInTheDocument();
    expect(screen.getByText("تعداد معتبر وارد کنید.")).toBeInTheDocument();
    expect(screen.getByText("قیمت خرید معتبر وارد کنید.")).toBeInTheDocument();
    expect(adminAction).not.toHaveBeenCalled();
  });

  it("can add and remove product lines but keeps at least one", () => {
    render(<ReceiptForm receipt={null} onSaved={vi.fn()} />);
    expect(screen.getByRole("button", { name: "حذف ردیف" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "افزودن کالا" }));
    expect(screen.getAllByRole("button", { name: "حذف ردیف" })).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: "حذف ردیف" })[0]!);
    expect(screen.getAllByRole("button", { name: "حذف ردیف" })).toHaveLength(1);
  });

  it("edits an existing draft: shows its lines and total and patches the receipt", async () => {
    const onSaved = vi.fn();
    render(<ReceiptForm receipt={draft} onSaved={onSaved} />);
    expect(screen.getByText("یخچال")).toBeInTheDocument();
    expect(screen.getByText(formatToman(4000))).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("تعداد"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره‌ی پیش‌نویس" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("PATCH", "inventory/receipts/9/", {
      supplier: 3, invoice_number: "INV-1", note: "", lines: [{ product: 5, variant: null, quantity: 6, unit_cost: 1000, serials: [] }],
    }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });

  it("shows the server's explanation when a receipt is rejected", async () => {
    adminAction.mockResolvedValue({ ok: false, message: "اطلاعات واردشده نامعتبر است.", errors: { lines: ["یک کالا را فقط یک‌بار در رسید بیاورید."] }, status: 400 });
    render(<ReceiptForm receipt={draft} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "ذخیره‌ی پیش‌نویس" }));
    expect(await screen.findByText("یک کالا را فقط یک‌بار در رسید بیاورید.")).toBeInTheDocument();
  });
});
