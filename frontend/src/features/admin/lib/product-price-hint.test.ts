import { describe, expect, it } from "vitest";

import { profitHint } from "./product-price-hint";

const plain = { price: 1000, final_price: 1000, discount_percent: 0, cost_price: 600, variants: [] };
const colored = { ...plain, variants: [{ variant_label: "سفید", price_delta: 0, cost_delta: 0 }, { variant_label: "مشکی", price_delta: 200, cost_delta: 100 }] };

describe("profitHint", () => {
  it("reports the profit of a product without colors", () => {
    expect(profitHint(plain, "price", 1500)).toMatchObject({ tone: "success", notes: [] });
    expect(profitHint(plain, "price", 500)).toMatchObject({ tone: "danger" });
  });

  it("applies the active discount before comparing with the cost", () => {
    const discounted = { ...plain, final_price: 900, discount_percent: 10 };
    expect(profitHint(discounted, "price", 1000).text).toContain("۳۰۰");
  });

  it("lists where each color ends up when the product price moves", () => {
    const hint = profitHint(colored, "price", 2000);
    expect(hint.notes).toEqual(["سفید: ۲٬۰۰۰ تومان", "مشکی: ۲٬۲۰۰ تومان"]);
    expect(hint.tone).toBe("success");
  });

  it("warns when a color would sell below its own purchase price", () => {
    const hint = profitHint(colored, "cost_price", 1100);
    expect(hint.tone).toBe("danger");
    expect(hint.notes).toEqual(["سفید: ۱٬۱۰۰ تومان", "مشکی: ۱٬۲۰۰ تومان"]);
  });

  it("only says the change applies to all colors when none has its own difference", () => {
    expect(profitHint({ ...plain, variants: [{ variant_label: "سفید", price_delta: 0, cost_delta: 0 }] }, "price", 1500).notes).toEqual(["این تغییر برای هر ۱ تنوع و رنگ محصول اعمال می‌شود."]);
  });
});
