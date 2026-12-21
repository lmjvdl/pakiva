import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { formatNumber } from "@/lib/format";
import type { ProductDetail } from "@/features/catalog/schemas";
import { ProductPurchase } from "./product-purchase";

const addToCart = vi.fn();
vi.mock("@/features/alerts/components/notify-me", () => ({ NotifyMe: () => <span>notify</span> }));
vi.mock("@/features/cart/components/add-to-cart", () => ({
  AddToCart: (props: { variantId: number | null; inStock: boolean; maxQuantity: number }) => (
    <button type="button" disabled={!props.inStock} onClick={() => addToCart(props.variantId, props.maxQuantity)}>add</button>
  ),
}));

const base = {
  id: 1, title: "یخچال", final_price: 1000, brand: { id: 1, name: "برند", slug: "b" }, category: { id: 1, name: "دسته", slug: "c" },
  in_stock: true, stock: 7, variants: [
    { id: 10, name: "قرمز", hex_code: "#FF0000", stock: 0, in_stock: false, price: 1000, final_price: 1000 },
    { id: 11, name: "آبی", hex_code: "#0000FF", stock: 3, in_stock: true, price: 1000, final_price: 1000 },
    { id: 12, name: "سبز", hex_code: "#00FF00", stock: 4, in_stock: true, price: 1500, final_price: 1500 },
  ],
} as unknown as ProductDetail;

describe("ProductPurchase", () => {
  it("preselects the first color in stock, disables sold-out colors and caps quantity per color", () => {
    render(<ProductPurchase product={base} />);
    expect(screen.getByRole("radio", { name: "قرمز" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "آبی" })).toBeChecked();
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(11, 3);
  });
  it("switches the purchased variant when another color is chosen", () => {
    render(<ProductPurchase product={base} />);
    fireEvent.click(screen.getByRole("radio", { name: "سبز" }));
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(12, 4);
  });
  it("shows the price of the chosen color", () => {
    render(<ProductPurchase product={base} />);
    expect(screen.getByText(formatNumber(1000))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "سبز" }));
    expect(screen.getByText(formatNumber(1500))).toBeInTheDocument();
  });
  it("warns when few units are left", () => {
    render(<ProductPurchase product={base} />);
    expect(screen.getByText(/تنها ۳ عدد/)).toBeInTheDocument();
  });
  it("blocks purchase when every color is sold out", () => {
    const soldOut = { ...base, variants: base.variants.map((v) => ({ ...v, stock: 0, in_stock: false })) } as ProductDetail;
    render(<ProductPurchase product={soldOut} />);
    expect(screen.getByText("add")).toBeDisabled();
  });
  it("uses a plain add button for products without colors", () => {
    render(<ProductPurchase product={{ ...base, variants: [] }} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(null, 7);
  });
});
