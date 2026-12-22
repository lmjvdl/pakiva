import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FooterBadges } from "./footer-badges";

const badge = { href: "https://trustseal.enamad.ir/?id=1&Code=abc", image: "https://trustseal.enamad.ir/logo.aspx?id=1&Code=abc" };

describe("FooterBadges", () => {
  it("shows the DigiPay payment note linking to the payment methods page", () => {
    render(<FooterBadges enamad={undefined} badge={null} />);
    const link = screen.getByRole("link", { name: /درگاه دیجی‌پی/ });
    expect(link).toHaveAttribute("href", "/payment-methods");
    expect(screen.getByRole("img", { name: "دیجی‌پی" })).toHaveAttribute("src", "/brand/digipay.svg");
  });
  it("shows the SalamPay payment note next to it", () => {
    render(<FooterBadges enamad={undefined} badge={null} />);
    expect(screen.getByRole("link", { name: /درگاه سلام‌پی/ })).toHaveAttribute("href", "/payment-methods");
    expect(screen.getByRole("img", { name: "سلام‌پی" })).toHaveAttribute("src", "/brand/salampay.svg");
  });
  it("shows the E-Namad seal in the large size when the official link is valid", () => {
    render(<FooterBadges enamad={badge.href} badge={badge} />);
    expect(screen.getByRole("img", { name: "نماد اعتماد الکترونیکی" })).toHaveClass("h-24");
  });
  it("falls back to a text link for an unrecognised E-Namad URL", () => {
    render(<FooterBadges enamad="https://example.com/seal" badge={null} />);
    expect(screen.getByRole("link", { name: "نماد اعتماد الکترونیکی" })).toHaveAttribute("href", "https://example.com/seal");
  });
});
