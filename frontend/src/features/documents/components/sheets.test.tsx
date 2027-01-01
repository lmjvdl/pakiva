import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ContractSheet } from "@/features/documents/components/contract-sheet";
import { InvoiceSheet } from "@/features/documents/components/invoice-sheet";
import type { ContractDoc, InvoiceDoc } from "@/features/documents/lib/schemas";

const store = {
  name: "هوم‌پلاس", legal_name: "", phone: "021", address: "", postal_code: "", economic_code: "123", national_id: "", registration_number: "", website: "", footer_note: "با تشکر", logo: "",
};
const bank = { bank_name: "ملت", holder_name: "فروشگاه", account_number: "123456", iban: "IR120000000000000000000001", card_number: "" };

const contract: ContractDoc = {
  store, banks: [bank], terms: ["بند اول", "بند دوم"],
  contract: { number: "IC0000001", date: "2026-05-01", first_due_date: "2026-06-01", months: 2, cash_price: 12_000_000, down_payment: 3_000_000, principal: 9_000_000, profit_total: 1_080_000, total_payable: 10_080_000, late_monthly_percent: "3", early_discount_percent: "50" },
  buyer: { name: "علی", mobile: "09121234567", national_id: "0499370899" },
  items: [{ title: "گوشی", color: "", quantity: 1, unit_price: 12_000_000 }],
  installments: [
    { number: 1, due_date: "2026-06-01", amount: 5_040_000, paid_amount: 0, status: "pending" },
    { number: 2, due_date: "2026-07-01", amount: 5_040_000, paid_amount: 0, status: "pending" },
  ],
  guarantors: [{ name: "ضامن", mobile: "", national_id: "", address: "" }],
};

const invoice: InvoiceDoc = {
  kind: "in_store_sale",
  store, banks: [], tax: { enabled: true, percent: "10" },
  invoice: { number: "N1", date: "2026-05-01T10:00:00Z", discount: 1_000, shipping: 30_000, total: 129_000, vat: 11_727 },
  buyer: { name: "", mobile: "", address: "", postal_code: "" },
  lines: [{ title: "جاروبرقی", color: "", quantity: 2, unit_price: 50_000, total: 100_000, insurance: 0 }],
};

describe("ContractSheet", () => {
  it("prints the schedule, total in words, accounts and terms", () => {
    render(<ContractSheet doc={contract} />);
    expect(screen.getByText("جدول اقساط")).toBeInTheDocument();
    expect(screen.getByText(/ده میلیون و هشتاد هزار تومان/)).toBeInTheDocument();
    expect(screen.getByText("بند دوم")).toBeInTheDocument();
    expect(within(screen.getByText("حساب‌های پرداخت").closest("section") as HTMLElement).getByText(/۱۲۳۴۵۶/)).toBeInTheDocument();
  });

  it("adds a guarantor signature box only when there is a guarantor", () => {
    const { rerender } = render(<ContractSheet doc={contract} />);
    expect(screen.getByText("ضامن", { selector: "div" })).toBeInTheDocument();
    rerender(<ContractSheet doc={{ ...contract, guarantors: [] }} />);
    expect(screen.queryByText("ضامن", { selector: "div" })).not.toBeInTheDocument();
  });
});

describe("InvoiceSheet", () => {
  it("shows VAT, the payable total in words and a blank buyer box", () => {
    render(<InvoiceSheet doc={invoice} />);
    expect(screen.getByText("صورت‌حساب فروش کالا")).toBeInTheDocument();
    expect(screen.getByText(/صد و بیست و نه هزار تومان/)).toBeInTheDocument();
    expect(screen.getByText(/مالیات بر ارزش افزوده/)).toBeInTheDocument();
    expect(screen.getByText("نام و نشانی خریدار:")).toBeInTheDocument();
  });

  it("names the seller on an online order and asks for no signatures", () => {
    render(<InvoiceSheet doc={{ ...invoice, kind: "order", store: { ...store, address: "خیابان ولیعصر" } }} />);
    const seller = screen.getByText("مشخصات فروشنده").closest("section") as HTMLElement;
    expect(within(seller).getByText(store.name)).toBeInTheDocument();
    expect(within(seller).getByText("خیابان ولیعصر")).toBeInTheDocument();
    expect(within(seller).getByText("۰۲۱")).toBeInTheDocument();
    expect(screen.queryByText("امضا و مهر")).not.toBeInTheDocument();
  });

  it("keeps the signatures of an over-the-counter sale", () => {
    render(<InvoiceSheet doc={invoice} />);
    expect(screen.getAllByText("امضا و مهر")).toHaveLength(2);
    expect(screen.queryByText("مشخصات فروشنده")).not.toBeInTheDocument();
  });
});
