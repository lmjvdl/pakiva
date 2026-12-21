import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProfileMenu } from "./profile-menu";

const cartState = vi.hoisted(() => ({ itemsCount: 0 }));
vi.mock("@/features/cart/components/cart-provider", async () => {
  const schemas = await import("@/features/cart/schemas");
  return { useCart: () => ({ cart: { ...schemas.emptyCart, items_count: cartState.itemsCount } }) };
});

describe("ProfileMenu", () => {
  it("lists the cart first, then every account section", () => {
    render(<ProfileMenu />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/cart", "/orders", "/profile/addresses", "/returns", "/tickets", "/feedback"]);
  });
  it("shows how many items wait in the cart", () => {
    cartState.itemsCount = 3;
    render(<ProfileMenu />);
    expect(screen.getByRole("link", { name: /سبد خرید/ })).toHaveTextContent("۳");
  });
});
