import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CartAddedPrompt } from "./cart-added-prompt";

const state = vi.hoisted(() => ({ authenticated: false, justAdded: null as unknown, dismiss: vi.fn(), pathname: "/product/x" }));

vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("@/features/cart/components/cart-provider", () => ({
  useCart: () => ({ authenticated: state.authenticated, justAdded: state.justAdded, dismissJustAdded: state.dismiss }),
}));

const line = { product_id: 1, variant_id: null, variant: null, available: true, product: { title: "یخچال آریا", cover: null } };

describe("CartAddedPrompt", () => {
  beforeEach(() => {
    state.authenticated = false;
    state.justAdded = line;
    state.pathname = "/product/x";
    state.dismiss.mockClear();
  });
  it("sends guests through login to checkout and offers to keep shopping", () => {
    render(<CartAddedPrompt />);
    expect(screen.getByRole("link", { name: "ورود و تکمیل خرید" })).toHaveAttribute("href", "/login?next=/checkout");
    fireEvent.click(screen.getByRole("button", { name: "ادامه خرید" }));
    expect(state.dismiss).toHaveBeenCalled();
  });
  it("goes straight to checkout for signed-in shoppers", () => {
    state.authenticated = true;
    render(<CartAddedPrompt />);
    expect(screen.getByRole("link", { name: "تکمیل خرید" })).toHaveAttribute("href", "/checkout");
  });
  it("stays hidden when nothing was added or the cart is already on screen", () => {
    state.pathname = "/cart";
    const { container } = render(<CartAddedPrompt />);
    expect(container).toBeEmptyDOMElement();
  });
});
