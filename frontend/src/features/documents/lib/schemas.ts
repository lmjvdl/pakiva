import { z } from "zod";

const store = z.object({
  name: z.string(), legal_name: z.string(), phone: z.string(), address: z.string(), postal_code: z.string(), economic_code: z.string(), national_id: z.string(),
  registration_number: z.string(), website: z.string(), footer_note: z.string(), logo: z.string(),
});
const bank = z.object({ bank_name: z.string(), holder_name: z.string(), account_number: z.string(), iban: z.string(), card_number: z.string() });
const common = { store, banks: z.array(bank) };

export const contractDocSchema = z.object({
  ...common,
  terms: z.array(z.string()),
  contract: z.object({
    number: z.string(), date: z.string(), first_due_date: z.string(), months: z.number(), cash_price: z.number(), down_payment: z.number(), principal: z.number(),
    profit_total: z.number(), total_payable: z.number(), late_monthly_percent: z.string(), early_discount_percent: z.string(),
  }),
  buyer: z.object({ name: z.string(), mobile: z.string(), national_id: z.string() }),
  items: z.array(z.object({ title: z.string(), color: z.string(), quantity: z.number(), unit_price: z.number() })),
  installments: z.array(z.object({ number: z.number(), due_date: z.string(), amount: z.number(), paid_amount: z.number(), status: z.string() })),
  guarantors: z.array(z.object({ name: z.string(), mobile: z.string(), national_id: z.string(), address: z.string() })),
});

export const invoiceDocSchema = z.object({
  ...common,
  kind: z.enum(["order", "in_store_sale"]),
  tax: z.object({ enabled: z.boolean(), percent: z.string() }),
  invoice: z.object({ number: z.string(), date: z.string(), discount: z.number(), shipping: z.number(), total: z.number(), vat: z.number() }),
  buyer: z.object({ name: z.string(), mobile: z.string(), address: z.string(), postal_code: z.string() }),
  lines: z.array(z.object({ title: z.string(), color: z.string(), quantity: z.number(), unit_price: z.number(), total: z.number(), insurance: z.number() })),
});

export type StoreInfo = z.infer<typeof store>;
export type BankInfo = z.infer<typeof bank>;
export type ContractDoc = z.infer<typeof contractDocSchema>;
export type InvoiceDoc = z.infer<typeof invoiceDocSchema>;
