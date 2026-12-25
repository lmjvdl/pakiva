import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AccessGate } from "./access-gate";
import { AccessProvider } from "@/features/admin/lib/access-context";

const usePathname = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname }));

const open = (path: string) => {
  usePathname.mockReturnValue(path);
  render(<AccessProvider access={{ is_superuser: false, permissions: ["orders.order.view"] }}><AccessGate>page</AccessGate></AccessProvider>);
};

it("renders a permitted page", () => {
  open("/admin/orders/4");
  expect(screen.getByText("page")).toBeInTheDocument();
});

it("explains a refused one instead of rendering it", () => {
  open("/admin/settings/payment");
  expect(screen.queryByText("page")).toBeNull();
  expect(screen.getByRole("heading", { name: "به این بخش دسترسی ندارید" })).toBeInTheDocument();
});
