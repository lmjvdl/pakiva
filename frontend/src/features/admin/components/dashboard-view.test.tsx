import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { DashboardView } from "./dashboard-view";
import { AccessProvider } from "@/features/admin/lib/access-context";

const adminGet = vi.hoisted(() => vi.fn());
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminGet }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));
vi.mock("@/features/admin/lib/realtime/context", () => ({
  useRealtime: () => ({ snapshot: { orders_to_process: 3, open_tickets: 0 }, subscribe: () => () => undefined }),
}));

const show = (permissions: string[], is_superuser = false) => render(<AccessProvider access={{ is_superuser, permissions }}><DashboardView /></AccessProvider>);
const requested = () => adminGet.mock.calls.map(([url]) => String(url).split("?")[0]);

beforeEach(() => {
  adminGet.mockReset();
  adminGet.mockResolvedValue({ ok: true, data: { results: [{ id: 1, number: "KP-1", total: 5000, status_label: "پرداخت‌شده", created_at: "2026-01-01T00:00:00Z" }] } });
});

it("lists only permitted waiting work and folds the clear sections", () => {
  show(["orders.order.view", "tickets.ticket.view"]);
  expect(screen.getByRole("link", { name: /سفارش در انتظار پردازش/ })).toHaveTextContent("۳");
  expect(screen.getByText("۳ بخش بدون کار مانده")).toBeInTheDocument();
  expect(screen.queryByText("کم‌موجودی")).toBeNull();
});

it("asks for no report the seller may not see, and still shows the latest orders", async () => {
  show(["orders.order.view"]);
  expect(await screen.findByText("KP-1")).toBeInTheDocument();
  expect(requested()).toEqual(["orders/orders/"]);
  expect(screen.queryByText("فروش کالا")).toBeNull();
});

it("shows sales to those who may see profit", async () => {
  show([], true);
  await waitFor(() => expect(requested()).toContain("reports/overview/"));
  expect(screen.getByText("فروش کالا")).toBeInTheDocument();
});
