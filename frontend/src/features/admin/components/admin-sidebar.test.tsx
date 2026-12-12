import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { AdminSidebar } from "./admin-sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/brands" }));

const liveCounts: Record<string, number> = vi.hoisted(() => ({ orders_to_process: 0, open_tickets: 0, pending_reviews: 0, pending_buyer_photos: 0, pending_questions: 0, pending_comments: 0, new_feedback: 0 }));
vi.mock("@/features/admin/lib/realtime/context", () => ({
  useRealtime: () => ({ counts: liveCounts, events: [], dismiss: () => undefined }),
}));

it("opens the active group and highlights the current page", () => {
  render(<AdminSidebar onNavigate={() => undefined} />);
  expect(screen.getByRole("link", { name: "برندها" })).toHaveAttribute("aria-current", "page");
});

it("filters menu items by search across groups", async () => {
  render(<AdminSidebar onNavigate={() => undefined} />);
  await userEvent.type(screen.getByLabelText("جستجو در منو"), "تیکت");
  expect(screen.getByRole("link", { name: /تیکت‌ها/ })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "برندها" })).toBeNull();
});

it("renders icon-only links with accessible names when collapsed", () => {
  render(<AdminSidebar collapsed onNavigate={() => undefined} />);
  expect(screen.getByRole("link", { name: "کاتالوگ" })).toBeInTheDocument();
  expect(screen.queryByLabelText("جستجو در منو")).toBeNull();
});

it("shows a badge on a live event's group and on its own sidebar item", async () => {
  liveCounts.pending_reviews = 2;
  render(<AdminSidebar onNavigate={() => undefined} />);
  expect(screen.getByRole("button", { name: /تعامل با مشتریان/ }).textContent).toContain("2");
  await userEvent.type(screen.getByLabelText("جستجو در منو"), "دیدگاه و امتیاز محصولات");
  expect(screen.getByRole("link", { name: /دیدگاه و امتیاز محصولات/ }).textContent).toContain("2");
  liveCounts.pending_reviews = 0;
});
