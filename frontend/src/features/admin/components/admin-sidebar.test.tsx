import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { AdminSidebar } from "./admin-sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/brands" }));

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
