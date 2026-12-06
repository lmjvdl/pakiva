import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UserDetail } from "./user-screens";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const adminGet = vi.fn();
const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", () => ({
  adminGet: (path: string) => adminGet(path),
  adminAction: (method: string, path: string, body: unknown) => adminAction(method, path, body),
}));

const user = {
  id: 7, mobile: "09120000000", username: "09120000000", first_name: "علی", last_name: "رضایی", email: "", is_active: true, is_superuser: false,
  orders_count: 2, total_spent: 400000, average_order: 200000, last_order_at: "2026-12-01T10:00:00Z", date_joined: "2026-11-01T10:00:00Z", last_login: "",
  recent_orders: [{ id: 3, number: "PK1", created_at: "2026-12-01T10:00:00Z", total: 300000, status_label: "تحویل‌شده" }],
  addresses: [{ id: 1, title: "خانه", receiver_name: "علی", receiver_mobile: "09120000000", province_name: "تهران", city_name: "تهران", address_line: "ولیعصر" }],
};

describe("UserDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminGet.mockResolvedValue({ ok: true, data: user });
    adminAction.mockResolvedValue({ ok: true, data: {} });
  });

  it("shows the profile, stats, orders and addresses", async () => {
    render(<UserDetail id="7" />);
    expect(await screen.findByText("PK1")).toBeInTheDocument();
    expect(screen.getByText("خانه")).toBeInTheDocument();
    expect(screen.getByDisplayValue("علی")).toBeInTheDocument();
    expect(adminGet).toHaveBeenCalledWith("users/7/");
  });

  it("saves edited profile fields with a PATCH", async () => {
    render(<UserDetail id="7" />);
    fireEvent.change(await screen.findByLabelText("ایمیل"), { target: { value: "a@b.ir" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("PATCH", "users/7/", { first_name: "علی", last_name: "رضایی", email: "a@b.ir" }));
  });

  it("offers activation for a deactivated account", async () => {
    adminGet.mockResolvedValue({ ok: true, data: { ...user, is_active: false } });
    render(<UserDetail id="7" />);
    fireEvent.click(await screen.findByRole("button", { name: "فعال‌سازی حساب" }));
    await waitFor(() => expect(adminAction).toHaveBeenCalledWith("PATCH", "users/7/", expect.objectContaining({ is_active: true })));
  });

  it("opens an order from the list", async () => {
    render(<UserDetail id="7" />);
    fireEvent.click(await screen.findByText("PK1"));
    expect(push).toHaveBeenCalledWith("/admin/orders/3");
  });
});
