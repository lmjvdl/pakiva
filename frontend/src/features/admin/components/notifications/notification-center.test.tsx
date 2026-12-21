import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { NotificationCenter } from "./notification-center";

const { fetchNotifications, markRead, markAllRead, push } = vi.hoisted(() => ({
  fetchNotifications: vi.fn(),
  markRead: vi.fn(),
  markAllRead: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/admin/lib/notifications/api", async (original) => ({
  ...(await original<typeof import("@/features/admin/lib/notifications/api")>()),
  fetchNotifications,
}));
vi.mock("@/features/admin/lib/notifications/context", () => ({
  useNotifications: () => ({ unread: 1, byCategory: { orders: 1 }, revision: 0, markRead, markUnread: vi.fn(), markAllRead }),
}));

const row = { id: 7, key: "order_placed", category: "orders", severity: "info", title: "ثبت سفارش جدید", message: "سفارش PK1 ثبت شد", url: "/admin/orders", created_at: new Date().toISOString(), is_read: false };

beforeEach(() => {
  vi.clearAllMocks();
  fetchNotifications.mockResolvedValue({ ok: true, message: "", data: { count: 1, next: null, results: [row] } });
});

it("lists notifications and marks one read when opened", async () => {
  render(<NotificationCenter open onClose={vi.fn()} />);
  expect(await screen.findByText("سفارش PK1 ثبت شد")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: /ثبت سفارش جدید/ }));
  expect(markRead).toHaveBeenCalledWith([7]);
});

it("marks everything read and filters by category", async () => {
  render(<NotificationCenter open onClose={vi.fn()} />);
  await screen.findByText("سفارش PK1 ثبت شد");
  await userEvent.click(screen.getByRole("button", { name: /خواندن همه/ }));
  expect(markAllRead).toHaveBeenCalledWith("");
  await userEvent.click(screen.getByRole("button", { name: /^سفارش‌ها/ }));
  await waitFor(() => expect(fetchNotifications).toHaveBeenLastCalledWith({ category: "orders", unreadOnly: false, page: 1 }));
});

it("shows an empty state", async () => {
  fetchNotifications.mockResolvedValue({ ok: true, message: "", data: { count: 0, next: null, results: [] } });
  render(<NotificationCenter open onClose={vi.fn()} />);
  expect(await screen.findByText("هنوز اعلانی دریافت نشده است.")).toBeInTheDocument();
});
