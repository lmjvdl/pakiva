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
  in_stock: true, stock: 7, installments: [], variants: [
    { id: 10, option_name: "", name: "قرمز", hex_code: "#FF0000", stock: 0, in_stock: false, price: 1000, final_price: 1000, installments: [] },
    { id: 11, option_name: "", name: "آبی", hex_code: "#0000FF", stock: 3, in_stock: true, price: 1000, final_price: 1000, installments: [] },
    { id: 12, option_name: "", name: "سبز", hex_code: "#00FF00", stock: 4, in_stock: true, price: 1500, final_price: 1500, installments: [] },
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
  it("opens with the variant the address asks for, unless it is sold out or unknown", () => {
    const { unmount } = render(<ProductPurchase product={base} requestedVariantId={12} />);
    expect(screen.getByRole("radio", { name: "سبز" })).toBeChecked();
    unmount();
    for (const requested of [10, 999, NaN]) {
      const view = render(<ProductPurchase product={base} requestedVariantId={requested} />);
      expect(screen.getByRole("radio", { name: "آبی" })).toBeChecked();
      view.unmount();
    }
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
  it("asks for the variety first, then offers only its colors, keeping the chosen color when it can", () => {
    const unit = (id: number, option_name: string, name: string, stock: number) => ({ id, option_name, name, hex_code: "#0000FF", stock, in_stock: stock > 0, price: 1000, final_price: 1000, installments: [] });
    const variants = [unit(1, "سایز ۱۶", "آبی", 3), unit(2, "سایز ۱۶", "قرمز", 4), unit(3, "سایز ۱۷", "آبی", 5), unit(4, "سایز ۱۷", "قرمز", 5), unit(5, "سایز ۱۸", "آبی", 0)];
    render(<ProductPurchase product={{ ...base, option_title: "سایز", variants } as ProductDetail} />);
    expect(screen.getByRole("radiogroup", { name: "سایز" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio", { name: /آبی|قرمز/ })).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "سایز ۱۸" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "قرمز" }));
    fireEvent.click(screen.getByRole("radio", { name: "سایز ۱۷" }));
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(4, 5);
  });
  it("shows a single picker for products divided only by variety", () => {
    const variants = [{ ...base.variants[1], option_name: "۴ نفره", name: "", hex_code: "" }, { ...base.variants[2], option_name: "۶ نفره", name: "", hex_code: "" }];
    render(<ProductPurchase product={{ ...base, option_title: "", variants } as ProductDetail} />);
    expect(screen.getAllByRole("radiogroup")).toHaveLength(1);
    fireEvent.click(screen.getByRole("radio", { name: "۶ نفره" }));
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(12, 4);
  });
  it("uses a plain add button for products without colors", () => {
    render(<ProductPurchase product={{ ...base, variants: [] }} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    fireEvent.click(screen.getByText("add"));
    expect(addToCart).toHaveBeenLastCalledWith(null, 7);
  });
});
