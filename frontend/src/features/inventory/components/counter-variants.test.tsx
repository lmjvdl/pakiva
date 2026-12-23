import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CounterVariants } from "./counter-variants";

const unit = (id: number, option_name: string, color_name: string, stock: number) => ({ id, option_name, color_name, color_hex: color_name && "#0000ff", variant_label: [option_name, color_name].filter(Boolean).join(" · "), stock, final_price: 1000 });
const product = { id: 1, title: "قابلمه", option_title: "سایز", final_price: 1000, variants: [unit(1, "سایز ۱۶", "آبی", 3), unit(2, "سایز ۱۶", "قرمز", 4), unit(3, "سایز ۱۷", "آبی", 5)] };

describe("CounterVariants", () => {
  it("opens on the variety named in the search and sells a color of it", () => {
    const onSell = vi.fn().mockResolvedValue(true);
    render(<ul><CounterVariants product={product} query="قابلمه 17" onSell={onSell} /></ul>);
    expect(screen.getByRole("radio", { name: /سایز ۱۷/ })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "فروختم" }));
    expect(onSell).toHaveBeenCalledWith(product.variants[2], 1, null, undefined);
  });

  it("switches the listed colors with the variety", () => {
    render(<ul><CounterVariants product={product} query="" onSell={vi.fn()} /></ul>);
    expect(screen.getAllByRole("button", { name: "فروختم" })).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: /سایز ۱۷/ }));
    expect(screen.getAllByRole("button", { name: "فروختم" })).toHaveLength(1);
  });

  it("lists varieties directly when they have no colors", () => {
    const plain = { ...product, variants: [unit(1, "کوچک", "", 3), unit(2, "بزرگ", "", 4)] };
    render(<ul><CounterVariants product={plain} query="" onSell={vi.fn()} /></ul>);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByText("بزرگ")).toBeInTheDocument();
  });
});
