import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { StocktakeCountScreen } from "./stocktake-count-screen";

const adminGet = vi.fn();
const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminGet: (path: string) => adminGet(path),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

const line = (id: number, title: string, expected: number, counted: number | null, color = "") => ({ id, product: id, variant: null, product_title: title, sku: `S${id}`, color_name: color, variant_label: color, expected, counted, difference: counted === null ? null : counted - expected });
const open = {
  id: 5, number: "ST0000005", title: "پایان سال", status: "open", status_label: "در حال شمارش", lines_total: 3, lines_counted: 1, lines_different: 0,
  lines: [line(1, "یخچال", 10, 10), line(2, "جاروبرقی", 5, null), line(3, "لباسشویی", 7, null, "سفید")],
};

describe("StocktakeCountScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    markTourSeen("inventory-stocktake-count");
    adminGet.mockResolvedValue({ ok: true, data: open, message: "" });
    adminAction.mockResolvedValue({ ok: true, data: open, message: "ذخیره شد" });
  });

  it("shows each line with its system quantity and the progress", async () => {
    render(<StocktakeCountScreen id="5" />);
    expect(await screen.findByText("یخچال")).toBeInTheDocument();
    expect(screen.getByText("لباسشویی — سفید")).toBeInTheDocument();
    expect(screen.getByText("شمارش‌شده").nextElementSibling).toHaveTextContent("۱");
  });

  it("shows the difference as soon as a count is typed, without saving yet", async () => {
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده جاروبرقی"), { target: { value: "3" } });
    expect(screen.getByText("−۲")).toBeInTheDocument();
    expect(adminAction).not.toHaveBeenCalled();
  });

  it("saves only the lines that were edited", async () => {
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده جاروبرقی"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره‌ی شمارش‌ها" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stocktakes/5/counts/", { counts: [{ line: 2, counted: 4 }] }));
  });

  it("keeps the save button disabled until something changed", async () => {
    render(<StocktakeCountScreen id="5" />);
    await screen.findByText("یخچال");
    expect(screen.getByRole("button", { name: "ذخیره‌ی شمارش‌ها" })).toBeDisabled();
  });

  it("clearing a count sends null so it is left alone", async () => {
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده یخچال"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره‌ی شمارش‌ها" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stocktakes/5/counts/", { counts: [{ line: 1, counted: null }] }));
  });

  it("saves pending counts first and then applies after confirmation", async () => {
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده جاروبرقی"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "اعمال اختلاف‌ها" }));
    const dialog = await screen.findByRole("dialog", { name: "اعمال اختلاف‌ها" });
    fireEvent.click(within(dialog).getByRole("button", { name: "تأیید" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stocktakes/5/apply/", undefined));
    const paths = adminAction.mock.calls.map((call) => call[1]);
    expect(paths.indexOf("inventory/stocktakes/5/counts/")).toBeLessThan(paths.indexOf("inventory/stocktakes/5/apply/"));
  });

  it("does not apply when saving the counts failed", async () => {
    adminAction.mockImplementation((_method: string, path: string) => Promise.resolve(path.includes("counts") ? { ok: false, message: "خطا", errors: null, status: 400 } : { ok: true, data: open, message: "" }));
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده جاروبرقی"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "اعمال اختلاف‌ها" }));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "اعمال اختلاف‌ها" })).getByRole("button", { name: "تأیید" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalled());
    expect(adminAction.mock.calls.some((call) => String(call[1]).includes("apply"))).toBe(false);
  });

  it("filters to uncounted lines and by search text", async () => {
    render(<StocktakeCountScreen id="5" />);
    await screen.findByText("یخچال");
    fireEvent.click(screen.getByRole("button", { name: "شمارش‌نشده" }));
    expect(screen.queryByText("یخچال")).not.toBeInTheDocument();
    expect(screen.getByText("جاروبرقی")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("جستجوی کالا"), { target: { value: "لباس" } });
    expect(screen.queryByText("جاروبرقی")).not.toBeInTheDocument();
    expect(screen.getByText("لباسشویی — سفید")).toBeInTheDocument();
  });

  it("is read-only once applied", async () => {
    adminGet.mockResolvedValue({ ok: true, message: "", data: { ...open, status: "applied", status_label: "اعمال‌شده" } });
    render(<StocktakeCountScreen id="5" />);
    await screen.findByText("یخچال");
    expect(screen.queryByLabelText("تعداد شمارش‌شده یخچال")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "اعمال اختلاف‌ها" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "راهنمای این صفحه" })).not.toBeInTheDocument();
  });

  it("edits the title and note without losing typed counts", async () => {
    adminAction.mockResolvedValue({ ok: true, data: { ...open, title: "عنوان جدید", note: "یادداشت تازه" }, message: "اطلاعات انبارگردانی ذخیره شد." });
    render(<StocktakeCountScreen id="5" />);
    fireEvent.change(await screen.findByLabelText("تعداد شمارش‌شده جاروبرقی"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "ویرایش عنوان و توضیح" }));
    const dialog = await screen.findByRole("dialog", { name: /ویرایش انبارگردانی/ });
    expect(within(dialog).getByLabelText("عنوان")).toHaveValue("پایان سال");
    fireEvent.change(within(dialog).getByLabelText("عنوان"), { target: { value: "عنوان جدید" } });
    fireEvent.change(within(dialog).getByLabelText("توضیحات"), { target: { value: "یادداشت تازه" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("PATCH", "inventory/stocktakes/5/", { title: "عنوان جدید", note: "یادداشت تازه" }));
    expect(await screen.findByText("عنوان جدید", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("یادداشت تازه")).toBeInTheDocument();
    expect(screen.getByLabelText("تعداد شمارش‌شده جاروبرقی")).toHaveValue("4");
  });

  it("can still be edited after it was applied", async () => {
    adminGet.mockResolvedValue({ ok: true, message: "", data: { ...open, status: "applied", status_label: "اعمال‌شده" } });
    render(<StocktakeCountScreen id="5" />);
    expect(await screen.findByRole("button", { name: "ویرایش عنوان و توضیح" })).toBeInTheDocument();
  });
});
