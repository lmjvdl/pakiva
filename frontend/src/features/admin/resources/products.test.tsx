import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProductsScreen } from "./products";

vi.mock("next/navigation", async () => ({ ...(await import("@/test/search-params")), useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
const adminList = vi.fn();
const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
  adminGet: () => Promise.resolve({ ok: true, data: [] }),
  adminAction: (...args: unknown[]) => adminAction(...args),
}));

const lastProductsUrl = () => String(adminList.mock.calls.map(([url]) => String(url)).filter((url) => url.includes("catalog/products/?") || url.endsWith("catalog/products/")).at(-1));

describe("ProductsScreen deleted products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/admin/products");
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [{ id: 7, title: "قاب", sku: "C1", price: 1000, stock: 2, is_active: true }] } });
    adminAction.mockResolvedValue({ ok: true, data: null });
  });

  it("asks for deleted products only when the checkbox is ticked, and restores one", async () => {
    render(<ProductsScreen />);
    expect((await screen.findAllByText("حذف قاب")).length).toBeGreaterThan(0);
    expect(lastProductsUrl()).not.toContain("deleted");

    fireEvent.click(screen.getByLabelText("حذف‌شده‌ها"));
    const restore = await screen.findAllByRole("button", { name: "بازگردانی قاب" });
    await waitFor(() => expect(lastProductsUrl()).toContain("deleted=true"));
    expect(screen.queryByText("حذف قاب")).toBeNull();
    expect(screen.queryByRole("switch")).toBeNull();

    const loads = adminList.mock.calls.length;
    fireEvent.click(restore[0]!);
    await waitFor(() => expect(adminList.mock.calls.length).toBeGreaterThan(loads));
    expect(adminAction).toHaveBeenCalledWith("POST", "catalog/products/7/restore/");
  });
});
