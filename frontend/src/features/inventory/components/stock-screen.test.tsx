import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { StockScreen } from "./stock-screen";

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
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const plain = { id: 1, title: "یخچال ساید", sku: "FR-1", category_name: "یخچال", stock: 12, reorder_level: 0, low_level: 5, status: "ok", variants: [], is_active: true };
const colored = {
  id: 2, title: "ماشین لباسشویی", sku: "WM-1", category_name: "لباسشویی", stock: 2, reorder_level: 4, low_level: 4, status: "low", is_active: true,
  variants: [{ id: 10, color_name: "سفید", variant_label: "سفید", color_hex: "#ffffff", stock: 1 }, { id: 11, color_name: "مشکی", variant_label: "مشکی", color_hex: "#000000", stock: 1 }],
};
const overview = { products: 2, units: 14, cost_value: 1000, retail_value: 2000, out_of_stock: 0, low_stock: 1, open_stocktakes: 0, draft_receipts: 0 };

describe("StockScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    markTourSeen("inventory-stock");
    adminList.mockResolvedValue({ ok: true, data: { count: 2, results: [plain, colored] } });
    adminGet.mockImplementation((path: string) =>
      Promise.resolve(path.includes("overview") ? { ok: true, data: overview, message: "" } : { ok: true, data: { count: 0, results: [] }, message: "موجودی همه کالاها با دفتر حرکات همخوان است." }),
    );
    adminAction.mockResolvedValue({ ok: true, data: {}, message: "ثبت شد" });
  });

  it("shows the overview numbers, stock, status and the colors of each product", async () => {
    render(<StockScreen />);
    expect(await screen.findByText("یخچال ساید")).toBeInTheDocument();
    expect(screen.getByText("ماشین لباسشویی")).toBeInTheDocument();
    expect(screen.getByText("سفید")).toBeInTheDocument();
    expect(screen.getByText("مشکی")).toBeInTheDocument();
    expect(screen.getByText("موجود", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("کم‌موجودی", { selector: "span" })).toBeInTheDocument();
    expect(await screen.findByText("کل موجودی (عدد)")).toBeInTheDocument();
  });

  it("starts filtered when opened from a low-stock alert", async () => {
    window.history.replaceState(null, "", "/?status=low");
    render(<StockScreen />);
    await screen.findByText("یخچال ساید");
    expect(adminList.mock.calls.at(0)?.[0]).toContain("status=low");
  });

  it("adjusts stock: decrease for damage is sent as a negative change with the reason", async () => {
    render(<StockScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "تعدیل" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: /تعدیل موجودی/ });
    fireEvent.click(within(dialog).getByRole("radio", { name: "کاهش موجودی" }));
    fireEvent.change(within(dialog).getByLabelText("تعداد"), { target: { value: "۳" } });
    fireEvent.change(within(dialog).getByLabelText("توضیح (اختیاری)"), { target: { value: "شمارش" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "ثبت تغییر" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stock/adjust/", { product: 1, variant: null, kind: "adjustment", delta: -3, note: "شمارش" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /تعدیل موجودی/ })).not.toBeInTheDocument());
  });

  it("refuses an empty or zero quantity without calling the server", async () => {
    render(<StockScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "تعدیل" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: /تعدیل موجودی/ });
    fireEvent.click(within(dialog).getByRole("button", { name: "ثبت تغییر" }));
    expect(await within(dialog).findByText("تعداد را به‌صورت عدد بزرگ‌تر از صفر وارد کنید.")).toBeInTheDocument();
    expect(adminAction).not.toHaveBeenCalled();
  });

  it("asks for the color of a multi-color product before sending", async () => {
    render(<StockScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "تعدیل" }))[1]!);
    const dialog = await screen.findByRole("dialog", { name: /تعدیل موجودی/ });
    fireEvent.change(within(dialog).getByLabelText("تعداد"), { target: { value: "2" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "ثبت تغییر" }));
    expect(await within(dialog).findByText("تنوع یا رنگ کالا را انتخاب کنید.")).toBeInTheDocument();
    expect(adminAction).not.toHaveBeenCalled();
  });

  it("shows the server's field error when the change is rejected", async () => {
    adminAction.mockResolvedValue({ ok: false, message: "اطلاعات واردشده نامعتبر است.", errors: { non_field_errors: ["موجودی کافی نیست."] }, status: 400 });
    render(<StockScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "تعدیل" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: /تعدیل موجودی/ });
    fireEvent.click(within(dialog).getByRole("radio", { name: "کاهش موجودی" }));
    fireEvent.change(within(dialog).getByLabelText("تعداد"), { target: { value: "99" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "ثبت تغییر" }));
    expect(await within(dialog).findByText("موجودی کافی نیست.")).toBeInTheDocument();
  });

  it("saves the reorder level", async () => {
    render(<StockScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "حد سفارش" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: /حد سفارش/ });
    fireEvent.change(within(dialog).getByLabelText(/هشدار وقتی موجودی/), { target: { value: "8" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stock/reorder-level/", { product: 1, reorder_level: 8 }));
  });

  it("links to the product's own history", async () => {
    render(<StockScreen />);
    const links = await screen.findAllByRole("link", { name: "تاریخچه" });
    expect(links[0]).toHaveAttribute("href", "/admin/inventory/movements?product=1");
  });

  it("reports a clean consistency check", async () => {
    render(<StockScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "بررسی همخوانی" }));
    expect(await screen.findByText("موجودی همه کالاها با دفتر حرکات همخوان است.")).toBeInTheDocument();
  });

  it("lists mismatches and repairs them on request", async () => {
    adminGet.mockImplementation((path: string) =>
      Promise.resolve(path.includes("overview")
        ? { ok: true, data: overview, message: "" }
        : { ok: true, message: "", data: { count: 1, results: [{ product: 1, variant: null, title: "یخچال ساید", color_name: "", variant_label: "", stock: 9, ledger: 5, difference: 4 }] } }),
    );
    render(<StockScreen />);
    fireEvent.click(await screen.findByRole("button", { name: "بررسی همخوانی" }));
    const dialog = await screen.findByRole("dialog", { name: "بررسی همخوانی موجودی" });
    expect(await within(dialog).findByText(/طبق تاریخچه/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "اصلاح همه" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stock/audit/fix/", undefined));
  });
});

describe("StockScreen onboarding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [plain] } });
    adminGet.mockResolvedValue({ ok: true, data: overview, message: "" });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });

  it("walks a first-time user through the page once, then never again", async () => {
    const first = render(<StockScreen />);
    expect(await screen.findByRole("dialog", { name: "نمای کلی انبار" }, { timeout: 3000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "رد کردن آموزش" }));
    expect(screen.queryByRole("dialog", { name: "نمای کلی انبار" })).not.toBeInTheDocument();
    first.unmount();

    render(<StockScreen />);
    await screen.findByText("یخچال ساید");
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(screen.queryByRole("dialog", { name: "نمای کلی انبار" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "راهنمای این صفحه" }));
    expect(await screen.findByRole("dialog", { name: "نمای کلی انبار" })).toBeInTheDocument();
  });
});
