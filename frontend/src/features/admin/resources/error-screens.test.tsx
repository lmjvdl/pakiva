import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ErrorsScreen } from "./error-screens";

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

const event = {
  id: 4, created_at: "2026-12-06T10:00:00Z", source: "postex", source_label: "پستکس", operation: "quote", operation_label: "استعلام هزینه ارسال",
  reason: "timeout", reason_label: "پاسخ نداد (زمان انتظار تمام شد)", method_title: "پست پیشتاز", http_status: null, detail: "ReadTimeout: slow",
  user: 7, user_mobile: "09120000000", order_number: "PK123", fallback_used: false, is_resolved: false,
  context: { destination_city: "تهران", items_total: 5000000, weight_grams: 1800 },
};

describe("ErrorsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [event] } });
    adminGet.mockResolvedValue({ ok: true, data: { total: 5, unresolved: 3, recent: 2 } });
    adminAction.mockResolvedValue({ ok: true, data: {} });
  });

  it("lists unresolved errors with who, when and what failed", async () => {
    render(<ErrorsScreen />);
    expect(await screen.findByText("09120000000")).toBeInTheDocument();
    expect(screen.getByText("PK123")).toBeInTheDocument();
    expect(screen.getByText("پست پیشتاز")).toBeInTheDocument();
    expect(adminList.mock.calls.at(0)?.[0]).toContain("is_resolved=false");
    expect(await screen.findByText("بررسی‌نشده", { selector: "p" })).toBeInTheDocument();
  });

  it("opens the full detail with request context and the raw answer", async () => {
    render(<ErrorsScreen />);
    fireEvent.click(await screen.findByText("PK123"));
    expect(await screen.findByText("جزئیات خطا")).toBeInTheDocument();
    expect(screen.getByText("شهر مقصد")).toBeInTheDocument();
    expect(screen.getByText("تهران")).toBeInTheDocument();
    expect(screen.getByText("ReadTimeout: slow")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "09120000000" })).toHaveAttribute("href", "/admin/users/7");
  });

  it("marks an error as reviewed", async () => {
    render(<ErrorsScreen />);
    fireEvent.click(await screen.findByText("PK123"));
    fireEvent.click(await screen.findByRole("button", { name: "بررسی شد" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("PATCH", "errors/events/4/", { is_resolved: true }));
  });
});
