const store = {
  name: "هوم‌پلاس", legal_name: "شرکت بازرگانی هوم‌پلاس لوازم خانگی", phone: "09137328210", address: "بروجن، بلوار مدرس", postal_code: "8861713511",
  economic_code: "411234567890", national_id: "14009876543", registration_number: "12345", website: "homeplusb.ir", footer_note: "کالای تحویل‌شده تا ۷ روز قابل تعویض است. با تشکر از اعتماد شما.", logo: "",
};
const banks = [
  { bank_name: "ملت", holder_name: "شرکت بازرگانی هوم‌پلاس لوازم خانگی", account_number: "6037991234567890", iban: "IR120120000000001234567890", card_number: "6104337812345678" },
  { bank_name: "پاسارگاد", holder_name: "هوم‌پلاس", account_number: "", iban: "IR330570000000000987654321", card_number: "" },
];

const line = (index: number, long = false) => ({
  title: long
    ? `گوشی موبایل سامسونگ مدل Galaxy S25 Ultra SM-S938B/DS دو سیم‌کارت ظرفیت ۵۱۲ گیگابایت و رم ۱۲ گیگابایت نسخه ${index}`
    : `گوشی موبایل شیائومی مدل Redmi Note ${index}`,
  color: index % 2 === 0 ? "مشکی تیتانیومی" : "",
  quantity: (index % 3) + 1,
  unit_price: 12_345_000 + index * 1_000_000,
  total: ((index % 3) + 1) * (12_345_000 + index * 1_000_000) + (index % 4 === 0 ? 150_000 : 0),
  insurance: index % 4 === 0 ? 150_000 : 0,
});

const invoice = (lines: ReturnType<typeof line>[], buyer: object) => ({
  store, banks, tax: { enabled: true, percent: "10" },
  invoice: { number: "PK916283344", date: "2026-12-17T16:07:19Z", discount: 500_000, shipping: 120_000, total: lines.reduce((sum, item) => sum + item.total, 0) - 500_000 + 120_000, vat: 4_567_891 },
  buyer, lines,
});

const buyer = { name: "محمدجواد حسین‌پور", mobile: "09137328210", address: "اصفهان، خیابان شیخ‌صدوق شمالی، کوچه‌ی شهید احمدی‌نژاد، پلاک ۱۲، طبقه سوم، واحد ۶", postal_code: "8183913511" };

export const DOCUMENTS = {
  "invoice-short": { path: "documents/orders/1/", data: invoice([line(1), line(2)], buyer) },
  "invoice-long": { path: "documents/orders/2/", data: invoice(Array.from({ length: 45 }, (_, i) => line(i + 1, i % 3 === 0)), { ...buyer, address: `${buyer.address} ${"بسیارطولانیبدونفاصله".repeat(6)}` }) },
  "invoice-counter": { path: "documents/in-store-sales/3/", data: invoice([line(1)], { name: "", mobile: "", address: "", postal_code: "" }) },
  contract: {
    path: "documents/contracts/4/",
    data: {
      store, banks,
      terms: Array.from({ length: 8 }, (_, i) => `بند ${i + 1}: خریدار متعهد است اقساط را در سررسید مقرر پرداخت کند و در صورت تأخیر، جریمه‌ی دیرکرد طبق توافق محاسبه و دریافت می‌شود.`),
      contract: { number: "IC0000007", date: "2026-12-01", first_due_date: "2027-01-01", months: 12, cash_price: 48_000_000, down_payment: 12_000_000, principal: 36_000_000, profit_total: 6_480_000, total_payable: 42_480_000, late_monthly_percent: "3", early_discount_percent: "50" },
      buyer: { name: "محمدجواد حسین‌پور", mobile: "09137328210", national_id: "0499370899" },
      items: [{ title: "گوشی موبایل اپل مدل iPhone 17 Pro Max ظرفیت ۵۱۲ گیگابایت", color: "نارنجی کیهانی", quantity: 1, unit_price: 48_000_000 }],
      installments: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, due_date: `2027-${String((i % 12) + 1).padStart(2, "0")}-01`, amount: 3_540_000, paid_amount: 0, status: "pending" })),
      guarantors: [
        { name: "علی رضایی", mobile: "09121234567", national_id: "0012345678", address: "تهران، خیابان ولیعصر، بالاتر از میدان ونک، کوچه‌ی بهار، پلاک ۴" },
        { name: "مریم احمدی", mobile: "09351234567", national_id: "0087654321", address: "اصفهان، خیابان چهارباغ عباسی" },
      ],
    },
  },
} as const;

export type DocumentName = keyof typeof DOCUMENTS;

/** Texts that must be on the sheet (and therefore in the PDF) for the document to count as complete. */
export const MUST_APPEAR: Record<DocumentName, string[]> = {
  "invoice-short": ["Redmi Note 2", "مبلغ قابل پرداخت", "فروشنده", "ملت"],
  "invoice-long": ["Galaxy S25 Ultra", "مبلغ به حروف", "مبلغ قابل پرداخت", "پاسارگاد", "امضا و مهر"],
  "invoice-counter": ["Redmi Note 1", "نام و نشانی خریدار", "خریدار"],
  contract: ["iPhone 17 Pro Max", "مریم احمدی", "جمع اقساط", "شرایط و تعهدات", "امضا و مهر"],
};
