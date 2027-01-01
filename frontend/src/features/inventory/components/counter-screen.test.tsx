import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { formatToman } from "@/lib/format";
import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { CounterScreen } from "./counter-screen";

const adminList = vi.fn();
const adminAction = vi.fn();
const adminGetAny = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
  adminGetAny: (url: string) => adminGetAny(url),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));

const grinder = {
  id: 1, title: "خردکن کاخلر", sku: "KH-1", stock: 5, status: "ok", low_level: 2, final_price: 1_200_000,
  variants: [{ id: 10, color_name: "سفید", variant_label: "سفید", color_hex: "#ffffff", stock: 3, final_price: 1_200_000 }, { id: 11, color_name: "مشکی", variant_label: "مشکی", color_hex: "#000000", stock: 2, final_price: 1_700_000 }],
};
const kettle = { id: 2, title: "کتری برقی", sku: "KT-1", stock: 4, status: "ok", low_level: 2, final_price: 500_000, variants: [] };
const sale = { id: 7, title: "خردکن کاخلر", color_name: "مشکی", variant_label: "مشکی", quantity: 1, total: 1_200_000, sold_at: "2026-12-10T10:00:00Z", actor_name: "علی", is_voided: false };

const unitRow = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

describe("CounterScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminGetAny.mockResolvedValue({ ok: false, message: "", errors: null, status: 500 });
    window.localStorage.clear();
    markTourSeen("inventory-counter");
    adminList.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, data: url.startsWith("inventory/in-store-sales") ? { count: 0, results: [] } : { count: 2, results: [grinder, kettle] } }),
    );
    adminAction.mockResolvedValue({ ok: true, data: { id: 7 }, message: "فروش حضوری ثبت شد و از موجودی کم شد." });
  });

  it("lists the best sellers first when nothing is typed", async () => {
    render(<CounterScreen />);
    expect(await screen.findByText("خردکن کاخلر")).toBeInTheDocument();
    expect(screen.getByText("پرفروش‌ترین کالاها")).toBeInTheDocument();
    expect(adminList.mock.calls.some((call) => String(call[0]).includes("ordering=-sold_count"))).toBe(true);
  });

  it("shows the product pictures and filters by what is chosen", async () => {
    adminGetAny.mockImplementation((url: string) => Promise.resolve({ ok: true, data: url.includes("facets") ? { price: { min: 1, max: 2 }, brands: [{ id: 1, name: "کاخلر", slug: "kachler", icon: null, count: 1 }], colors: [], attributes: [] } : [] }));
    adminList.mockImplementation((url: string) => Promise.resolve({ ok: true, data: url.startsWith("inventory/in-store-sales") ? { count: 0, results: [] } : { count: 1, results: [{ ...kettle, image: "/media/products/kettle.webp" }] } }));
    const { container } = render(<CounterScreen />);
    await screen.findByRole("button", { name: /کتری برقی/ });
    expect(container.querySelector('img[src$="/media/products/kettle.webp"]')).not.toBeNull();
    fireEvent.click(await screen.findByLabelText(/کاخلر/));
    await waitFor(() => expect(adminList.mock.calls.some(([url]) => String(url).includes("brand=kachler"))).toBe(true));
    expect(screen.getByRole("button", { name: "حذف فیلتر کاخلر" })).toBeInTheDocument();
  });

  it("shows each color at its own price", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /خردکن کاخلر/ }));
    expect(within(unitRow("مشکی")).getByText(new RegExp(formatToman(1_700_000).replace(/[()]/g, "\\$&")))).toBeInTheDocument();
    expect(within(unitRow("سفید")).getByText(new RegExp(formatToman(1_200_000).replace(/[()]/g, "\\$&")))).toBeInTheDocument();
  });

  it("sells one black unit with a single tap on «فروختم»", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /خردکن کاخلر/ }));
    expect(within(unitRow("سفید")).getByText("۳")).toBeInTheDocument();
    fireEvent.click(within(unitRow("مشکی")).getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/", { product: 1, variant: 11, quantity: 1 }));
    expect(await screen.findByRole("status")).toHaveTextContent("«خردکن کاخلر — مشکی» فروخته شد");
  });

  it("sells several at once with the stepper, never more than the stock", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /خردکن کاخلر/ }));
    const black = within(unitRow("مشکی"));
    fireEvent.click(black.getByRole("button", { name: "بیشتر" }));
    expect(black.getByRole("button", { name: "بیشتر" })).toBeDisabled();
    fireEvent.click(black.getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/", expect.objectContaining({ variant: 11, quantity: 2 })));
  });

  it("sells a product without colors directly", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /کتری برقی/ }));
    fireEvent.click(screen.getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/", { product: 2, variant: null, quantity: 1 }));
  });

  it("undoes the last sale through the sale itself, so it also leaves the reports", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /خردکن کاخلر/ }));
    fireEvent.click(within(unitRow("مشکی")).getByRole("button", { name: "فروختم" }));
    fireEvent.click(await screen.findByRole("button", { name: "برگردان" }));
    await waitFor(() => expect(adminAction).toHaveBeenLastCalledWith("POST", "inventory/in-store-sales/7/undo/", undefined));
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });

  it("shows the price a sale will be recorded at and sends it only when the seller changes it", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /کتری برقی/ }));
    expect(screen.getByText(formatToman(500_000))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تغییر قیمت" }));
    fireEvent.change(screen.getByLabelText("قیمت فروش هر عدد (تومان)"), { target: { value: "450000" } });
    fireEvent.click(screen.getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/", { product: 2, variant: null, quantity: 1, unit_price: 450_000 }));
  });

  it("keeps the site price when the price field is left as it was", async () => {
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /کتری برقی/ }));
    fireEvent.click(screen.getByRole("button", { name: "تغییر قیمت" }));
    fireEvent.click(screen.getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/", { product: 2, variant: null, quantity: 1 }));
  });

  it("lists recent sales and undoes an older one", async () => {
    adminList.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, data: url.startsWith("inventory/in-store-sales") ? { count: 2, results: [sale, { ...sale, id: 6, title: "کتری برقی", color_name: "", variant_label: "", is_voided: true }] } : { count: 1, results: [kettle] } }),
    );
    render(<CounterScreen />);
    expect(await screen.findByText("آخرین فروش‌های حضوری")).toBeInTheDocument();
    expect(screen.getByText("برگردانده شد")).toBeInTheDocument();
    const entry = screen.getByText(/خردکن کاخلر — مشکی/).closest("li") as HTMLElement;
    fireEvent.click(within(entry).getByRole("button", { name: "برگردان" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/in-store-sales/7/undo/", undefined));
  });

  it("does not claim a sale when the server refuses it", async () => {
    adminAction.mockResolvedValue({ ok: false, message: "موجودی کافی نیست.", errors: null, status: 400 });
    render(<CounterScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /کتری برقی/ }));
    fireEvent.click(screen.getByRole("button", { name: "فروختم" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalled());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("blocks selling a color that is out of stock", async () => {
    adminList.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, data: url.startsWith("inventory/in-store-sales") ? { count: 0, results: [] } : { count: 1, results: [{ ...grinder, variants: [{ id: 10, color_name: "سفید", variant_label: "سفید", color_hex: "#ffffff", stock: 0 }] }] } }),
    );
    render(<CounterScreen />);
    expect(await screen.findByRole("button", { name: "ناموجود" })).toBeDisabled();
  });

  it("opens the only match automatically and searches as the person types", async () => {
    render(<CounterScreen />);
    await screen.findByText("خردکن کاخلر");
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [kettle] } });
    fireEvent.change(screen.getByLabelText("جستجوی کالا"), { target: { value: "کتری" } });
    expect(await screen.findByRole("button", { name: "فروختم" })).toBeInTheDocument();
    expect(adminList.mock.calls.at(-1)?.[0]).toContain("search=");
    expect(screen.getByText("نتیجه‌ی جستجو")).toBeInTheDocument();
  });

  it("says so when nothing matches", async () => {
    render(<CounterScreen />);
    await screen.findByText("خردکن کاخلر");
    adminList.mockResolvedValue({ ok: true, data: { count: 0, results: [] } });
    fireEvent.change(screen.getByLabelText("جستجوی کالا"), { target: { value: "xyz" } });
    expect(await screen.findByText("کالایی با این نام یا کد پیدا نشد.")).toBeInTheDocument();
  });

  it("guides a first-time user once", async () => {
    window.localStorage.clear();
    render(<CounterScreen />);
    expect(await screen.findByRole("dialog", { name: "کالا را پیدا کنید" }, { timeout: 3000 })).toBeInTheDocument();
  });
});
