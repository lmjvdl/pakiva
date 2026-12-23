import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { ReceiptsScreen } from "./receipts-screen";

const adminList = vi.fn();
const adminGet = vi.fn();
const adminAction = vi.fn();
vi.mock("next/navigation", () => import("@/test/search-params"));
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
  adminGet: (path: string) => adminGet(path),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));

const line = { id: 1, product: 5, variant: null, product_title: "یخچال", sku: "FR-1", color_name: "", variant_label: "", quantity: 4, unit_cost: 1000, line_total: 4000 };
const draft = { id: 9, number: "RC0000009", supplier: 3, supplier_name: "الف", invoice_number: "INV-1", note: "", status: "draft", status_label: "پیش‌نویس", units: 4, total: 4000, created_by_name: "علی", created_at: "2026-12-06T10:00:00Z", confirmed_at: null, lines: [line] };
const confirmed = { ...draft, id: 8, number: "RC0000008", status: "confirmed", status_label: "تأییدشده", confirmed_at: "2026-12-06T12:00:00Z" };

describe("ReceiptsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    markTourSeen("inventory-receipts");
    adminList.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, data: url.startsWith("inventory/suppliers") ? { count: 0, results: [] } : { count: 2, results: [draft, confirmed] } }),
    );
    adminGet.mockImplementation((path: string) => Promise.resolve({ ok: true, data: path.includes("/8/") ? confirmed : draft, message: "" }));
    adminAction.mockResolvedValue({ ok: true, data: {}, message: "ثبت شد" });
  });

  it("lists receipts with supplier, units, total and status", async () => {
    render(<ReceiptsScreen />);
    expect(await screen.findByText("RC0000009")).toBeInTheDocument();
    expect(screen.getAllByText("الف").length).toBeGreaterThan(0);
    expect(screen.getByText("پیش‌نویس", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("تأییدشده", { selector: "span" })).toBeInTheDocument();
  });

  it("confirms a draft into stock", async () => {
    render(<ReceiptsScreen />);
    fireEvent.click(await screen.findByText("RC0000009"));
    fireEvent.click(await screen.findByRole("button", { name: "تأیید و ورود به انبار" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/receipts/9/confirm/", undefined));
  });

  it("a confirmed receipt can only be viewed", async () => {
    render(<ReceiptsScreen />);
    fireEvent.click(await screen.findByText("RC0000008"));
    const dialog = await screen.findByRole("dialog", { name: /رسید RC0000008/ });
    expect(within(dialog).getByText("یخچال")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "تأیید و ورود به انبار" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "ویرایش" })).not.toBeInTheDocument();
  });

  it("switches a draft into edit mode", async () => {
    render(<ReceiptsScreen />);
    fireEvent.click(await screen.findByText("RC0000009"));
    fireEvent.click(await screen.findByRole("button", { name: "ویرایش" }));
    expect(await screen.findByRole("button", { name: "ذخیره‌ی پیش‌نویس" })).toBeInTheDocument();
  });

  it("opens the empty form for a new receipt", async () => {
    render(<ReceiptsScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /رسید جدید/ }));
    expect(await screen.findByRole("button", { name: "ثبت پیش‌نویس رسید" })).toBeInTheDocument();
  });
});
