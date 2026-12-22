import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { SuppliersScreen } from "./suppliers-screen";

const adminList = vi.fn();
vi.mock("next/navigation", () => import("@/test/search-params"));
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));

describe("SuppliersScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    markTourSeen("inventory-suppliers");
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [{ id: 1, name: "تأمین‌کننده الف", phone: "02112345678", receipts_count: 3, is_active: true }] } });
  });

  it("lists suppliers with their receipt count", async () => {
    render(<SuppliersScreen />);
    expect(await screen.findByText("تأمین‌کننده الف")).toBeInTheDocument();
    expect(screen.getByText("۳")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "راهنمای این صفحه" })).toBeInTheDocument();
  });
});
