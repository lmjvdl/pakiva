import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { markTourSeen } from "@/features/onboarding/lib/tour-store";

import { MovementsScreen } from "./movements-screen";

const adminList = vi.fn();
vi.mock("next/navigation", () => import("@/test/search-params"));
vi.mock("@/features/admin/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/admin/lib/api")>()),
  adminList: (url: string) => adminList(url),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api/client")>()), notify: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

const rows = [
  { id: 2, created_at: "2026-12-06T10:00:00Z", product_title: "یخچال", sku: "FR-1", color_name: "", variant_label: "", kind: "order_reserve", kind_label: "رزرو برای سفارش", delta: -2, balance_after: 8, unit_cost: null, reference: "PK123", note: "", actor_name: "سیستم" },
  { id: 1, created_at: "2026-12-05T10:00:00Z", product_title: "یخچال", sku: "FR-1", color_name: "", variant_label: "", kind: "receipt", kind_label: "ورود کالا", delta: 10, balance_after: 10, unit_cost: 1000, reference: "RC1", note: "", actor_name: "علی رضایی" },
];

describe("MovementsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    markTourSeen("inventory-movements");
    adminList.mockResolvedValue({ ok: true, data: { count: 2, results: rows } });
  });

  it("shows signed changes, the balance after and who did it", async () => {
    render(<MovementsScreen />);
    expect(await screen.findByText("رزرو برای سفارش")).toBeInTheDocument();
    expect(screen.getByText("−۲")).toBeInTheDocument();
    expect(screen.getByText("+۱۰")).toBeInTheDocument();
    expect(screen.getByText("PK123")).toBeInTheDocument();
    expect(screen.getByText("علی رضایی")).toBeInTheDocument();
  });

  it("narrows to a single product when opened from the stock list and can show everything again", async () => {
    window.history.replaceState(null, "", "/?product=7");
    render(<MovementsScreen />);
    await screen.findByText("رزرو برای سفارش");
    expect(adminList.mock.calls.at(0)?.[0]).toContain("product=7");
    expect(screen.getByText("فقط یک کالا نمایش داده می‌شود")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "نمایش همه" }));
    await screen.findByText("رزرو برای سفارش");
    expect(adminList.mock.calls.at(-1)?.[0]).not.toContain("product=");
    expect(screen.queryByText("فقط یک کالا نمایش داده می‌شود")).not.toBeInTheDocument();
  });
});
