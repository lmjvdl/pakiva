import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { StocktakesScreen } from "./stocktakes-screen";

const push = vi.fn();
vi.mock("next/navigation", async () => ({ ...(await import("@/test/search-params")), useRouter: () => ({ push }) }));
const adminList = vi.fn();
const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));

const row = { id: 4, number: "ST0000004", title: "پایان سال", status: "open", status_label: "در حال شمارش", lines_total: 20, lines_counted: 5, lines_different: 2, created_at: "2026-12-06T10:00:00Z" };

describe("StocktakesScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    markTourSeen("inventory-stocktakes");
    adminList.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, data: url.startsWith("inventory/stocktakes") ? { count: 1, results: [row] } : { count: 0, results: [] } }),
    );
    adminAction.mockResolvedValue({ ok: true, data: { id: 11 }, message: "" });
  });

  it("shows counting progress and opens the count sheet on click", async () => {
    render(<StocktakesScreen />);
    expect(await screen.findByText("ST0000004")).toBeInTheDocument();
    expect(screen.getByText("۵ از ۲۰")).toBeInTheDocument();
    fireEvent.click(screen.getByText("ST0000004"));
    expect(push).toHaveBeenCalledWith("/admin/inventory/stocktakes/4");
  });

  it("starts a new session for everything and goes straight to counting", async () => {
    render(<StocktakesScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /انبارگردانی جدید/ }));
    fireEvent.click(await screen.findByRole("button", { name: "شروع شمارش" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("POST", "inventory/stocktakes/", { title: "", note: "", category: null, brand: null }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/inventory/stocktakes/11"));
  });
});
