import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProductForm } from "@/features/admin/components/product-form";
import type { FieldDef } from "@/features/admin/lib/fields";

const { adminSubmit, adminList, adminAction, adminGetAny } = vi.hoisted(() => ({ adminGetAny: vi.fn(), adminSubmit: vi.fn(), adminList: vi.fn(), adminAction: vi.fn() }));
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminSubmit, adminList, adminAction, adminGetAny }));
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/admin/products/5", useSearchParams: () => new URLSearchParams() }));

const fields: FieldDef[] = [
  { name: "title", label: "عنوان محصول", kind: "text", required: true },
  { name: "sku", label: "کد کالا", kind: "text", required: true },
  { name: "price", label: "قیمت فروش", kind: "price", required: true },
  { name: "stock", label: "موجودی", kind: "number", required: true },
  { name: "is_active", label: "فعال", kind: "checkbox" },
];
const row = {
  id: 5, title: "قاب", slug: "case", sku: "C-1", price: 1000, cost_price: 0, is_active: true, stock: 4, option_title: "",
  variants: [{ id: 1, option_name: "بزرگ", variant_label: "بزرگ", color: null, stock: 4 }],
  attribute_values: [{ attribute: 7, value_text: "چرم" }, { attribute: 8, value_text: "مشکی" }],
};
const attributes = [{ id: 7, name: "جنس", kind: "text", unit: "", options: [] }, { id: 8, name: "رنگ", kind: "text", unit: "", options: [] }];

const plain = { ...row, variants: [] };

const setup = (product: typeof row | typeof plain = row) => {
  const onSaved = vi.fn();
  render(<ProductForm fields={fields} row={product} onSaved={onSaved} />);
  return { onSaved, user: userEvent.setup(), save: () => screen.getByRole("button", { name: "ذخیره" }) };
};

describe("ProductForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminGetAny.mockResolvedValue({ ok: false, message: "", errors: null, status: 500 });
    Element.prototype.scrollIntoView = vi.fn();
    adminList.mockImplementation((url: string) => Promise.resolve({ ok: true, data: url.includes("attributes") ? { count: 2, results: attributes } : { count: 0, results: [] } }));
    adminSubmit.mockImplementation((_method: string, _path: string, body: { title?: string }) => Promise.resolve({ ok: true, data: { ...row, ...body, variants: [{ ...row.variants[0], stock: 9 }], attribute_values: [row.attribute_values[1]] } }));
  });

  it("saves the fields, the stock and the specs of the page together", async () => {
    const { onSaved, user, save } = setup();
    expect(save()).toBeDisabled();
    await user.type(screen.getByLabelText(/عنوان محصول/), " نو");
    const stock = screen.getByLabelText("موجودی بزرگ");
    await user.clear(stock);
    await user.type(stock, "9");
    await user.click(await screen.findByRole("button", { name: "حذف ردیف جنس" }));
    await user.click(save());
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(adminSubmit).toHaveBeenCalledTimes(1);
    expect(adminSubmit).toHaveBeenCalledWith("PATCH", "catalog/products/5/", {
      title: "قاب نو", option_title: "", variants: [{ id: 1, option_name: "بزرگ", color: null, stock: 9, price_delta: 0, cost_delta: 0 }],
      attributes: [{ attribute: 8, value_text: "مشکی" }],
    });
    expect(screen.getByLabelText("موجودی بزرگ")).toHaveValue("9");
    expect(save()).toBeDisabled();
  });

  it("sends only what was changed, so stock sold meanwhile is never overwritten", async () => {
    const { user, save } = setup();
    await user.type(screen.getByLabelText(/عنوان محصول/), "!");
    await user.click(save());
    await waitFor(() => expect(adminSubmit).toHaveBeenCalledWith("PATCH", "catalog/products/5/", { title: "قاب!" }));
  });

  it("keeps everything typed when the save is refused", async () => {
    adminSubmit.mockResolvedValue({ ok: false, message: "", errors: { title: ["تکراری است"], variants: [{ stock: ["زیاد است"] }] } });
    const { onSaved, user, save } = setup();
    await user.type(screen.getByLabelText(/عنوان محصول/), " نو");
    await user.type(screen.getByLabelText("موجودی بزرگ"), "0");
    await user.click(save());
    expect(await screen.findByText("تکراری است")).toBeInTheDocument();
    expect(screen.getByText("زیاد است")).toBeInTheDocument();
    expect(screen.getByLabelText(/عنوان محصول/)).toHaveValue("قاب نو");
    expect(screen.getByLabelText("موجودی بزرگ")).toHaveValue("40");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("saves the stock of a plain product from the price card", async () => {
    const { user, save } = setup(plain);
    const stock = screen.getByLabelText("موجودی *");
    await user.clear(stock);
    await user.type(stock, "12");
    expect(save()).toBeEnabled();
    await user.click(save());
    await waitFor(() => expect(adminSubmit).toHaveBeenCalledWith("PATCH", "catalog/products/5/", { stock: 12 }));
  });

  it("offers the stock of every variety in the price card, so the save button wakes up there too", async () => {
    const { user, save } = setup();
    expect(screen.queryByLabelText("موجودی *")).toBeNull();
    const stock = screen.getByLabelText("تعداد بزرگ");
    await user.clear(stock);
    await user.type(stock, "7");
    expect(screen.getByLabelText("موجودی بزرگ")).toHaveValue("7");
    await user.click(save());
    await waitFor(() => expect(adminSubmit).toHaveBeenCalledTimes(1));
    expect(adminSubmit.mock.lastCall?.[2]).toMatchObject({ variants: [{ id: 1, stock: 7 }] });
  });

  it("says why saving is blocked and lets an accidental division be undone", async () => {
    const { user, save } = setup(plain);
    await user.click(screen.getByRole("radio", { name: /^رنگ/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("رنگ همه‌ی ردیف‌ها را انتخاب کنید.");
    expect(save()).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: /^بدون تنوع/ }));
    await user.type(screen.getByLabelText("موجودی *"), "0");
    expect(save()).toBeEnabled();
  });

  it("copies the product and opens the copy", async () => {
    adminAction.mockResolvedValue({ ok: true, data: { id: 9 } });
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "کپی قاب" }));
    expect(adminAction).toHaveBeenCalledWith("POST", "catalog/products/5/duplicate/");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/products/9"));
  });

  it("opens the public page, storing unsaved changes first", async () => {
    const tab = { location: { replace: vi.fn() }, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "مشاهده در سایت" }));
    expect(open).toHaveBeenCalledWith("/product/case", "_blank", "noopener");
    await user.type(screen.getByLabelText(/عنوان محصول/), "!");
    await user.click(screen.getByRole("button", { name: "ذخیره و مشاهده در سایت" }));
    await waitFor(() => expect(tab.location.replace).toHaveBeenCalledWith("/product/case"));
    expect(adminSubmit).toHaveBeenCalledTimes(1);
  });

  it("adds a row to the specs table from the unused attributes", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "حذف ردیف رنگ" }));
    expect(screen.queryByRole("textbox", { name: "رنگ" })).toBeNull();
    await user.click(screen.getByRole("combobox", { name: /افزودن مشخصه/ }));
    await user.click(within(await screen.findByRole("listbox")).getByText("رنگ"));
    expect(screen.getByRole("textbox", { name: "رنگ" })).toHaveValue("");
  });

  it("offers the category's own attributes and the varieties while the product is still being created", async () => {
    const category: FieldDef = { name: "category", label: "دسته", kind: "text" };
    adminList.mockImplementation((url: string) => Promise.resolve({ ok: true, data: url.includes("attributes") ? { count: 2, results: [{ ...attributes[0], categories: [1] }, { ...attributes[1], categories: [9] }] } : { count: 0, results: [] } }));
    adminGetAny.mockResolvedValue({ ok: true, data: [{ id: 1, name: "گوشی", children: [{ id: 2, name: "سامسونگ", children: [] }] }] });
    const user = userEvent.setup();
    render(<ProductForm fields={[...fields, category]} row={null} onSaved={vi.fn()} />);
    await user.type(screen.getByLabelText(/عنوان محصول/), "نو");
    await user.type(screen.getByLabelText(/کد کالا/), "N-1");
    await user.type(screen.getByLabelText(/قیمت فروش/), "1000");
    await user.type(screen.getByLabelText(/دسته/), "2");
    await user.type(await screen.findByRole("textbox", { name: "جنس" }), "چرم");
    expect(screen.queryByRole("textbox", { name: "رنگ" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /^تنوعمدل/ }));
    await user.type(screen.getByLabelText("نام تنوع"), "الف");
    await user.click(screen.getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(adminSubmit).toHaveBeenCalledTimes(1));
    const [method, path, body] = adminSubmit.mock.calls[0]!;
    expect([method, path]).toEqual(["POST", "catalog/products/"]);
    expect(body).toMatchObject({ title: "نو", attributes: [{ attribute: 7, value_text: "چرم" }], variants: [{ option_name: "الف" }] });
    expect(body).not.toHaveProperty("stock");
  });
});
