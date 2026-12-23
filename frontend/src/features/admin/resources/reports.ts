import type { SummaryFormat } from "@/features/admin/lib/format-cell";

export interface ReportConfig {
  id: string;
  title: string;
  description: string;
  summary: { key: string; label: string; format: SummaryFormat }[];
  chart?: "timeseries";
  granularity?: boolean;
  dateRange?: boolean;
  statusDonut?: boolean;
}

const money: ReportConfig["summary"] = [
  { key: "revenue", label: "فروش کالا", format: "toman" },
  { key: "cost", label: "بهای خرید", format: "toman" },
  { key: "profit", label: "سود ناخالص", format: "toman" },
  { key: "margin", label: "حاشیه سود", format: "percent" },
  { key: "orders", label: "تعداد فروش (سایت و حضوری)", format: "number" },
  { key: "units", label: "تعداد کالا", format: "number" },
];

export const reportConfigs: Record<string, ReportConfig> = {
  sales: { id: "sales", title: "گزارش فروش و سود", description: "فروش سایت و فروش حضوری با هم (سفارش‌هایی که با روش «تحویل حضوری از فروشگاه» ثبت شده‌اند هم فروش حضوری حساب می‌شوند). سود = فروش کالا − قیمت فاکتور خرید. هزینه‌ی بیمه و ارسال جزو سود محاسبه نمی‌شود.", summary: [...money, { key: "discount", label: "مجموع تخفیف داده‌شده", format: "toman" }, { key: "store_revenue", label: "فروش حضوری", format: "toman" }, { key: "store_profit", label: "سود فروش حضوری", format: "toman" }], chart: "timeseries", granularity: true },
  products: { id: "products", title: "سود به تفکیک محصول", description: "پرفروش‌ترین و پرسودترین کالاها در بازه.", summary: money },
  variants: { id: "variants", title: "سود به تفکیک تنوع و رنگ", description: "از هر تنوع و رنگ چند عدد و با چه سودی فروخته شده است (فقط محصولات دارای تنوع یا رنگ).", summary: money },
  categories: { id: "categories", title: "سود به تفکیک دسته‌بندی", description: "عملکرد هر دسته‌بندی.", summary: money },
  owners: { id: "owners", title: "فروش و سود به تفکیک مالک", description: "فروش و سود هر مالک محصول در بازه.", summary: money },
  brands: { id: "brands", title: "سود به تفکیک برند", description: "عملکرد هر برند.", summary: money },
  discounts: { id: "discounts", title: "گزارش تخفیف‌ها", description: "فروش کالاهای تخفیف‌دار و میزان تخفیف داده‌شده.", summary: [
    { key: "discount_given", label: "مجموع تخفیف", format: "toman" }, { key: "discounted_revenue", label: "فروش کالاهای تخفیف‌دار", format: "toman" },
    { key: "discounted_profit", label: "سود کالاهای تخفیف‌دار", format: "toman" }, { key: "share_of_revenue", label: "سهم از کل فروش", format: "percent" },
  ] },
  customers: { id: "customers", title: "گزارش مشتریان", description: "خریداران جدید و قدیمی و پرخریدترین مشتریان.", summary: [
    { key: "buyers", label: "خریداران", format: "number" }, { key: "new_buyers", label: "خریدار جدید", format: "number" },
    { key: "returning", label: "خریدار بازگشتی", format: "number" }, { key: "signups", label: "ثبت‌نام جدید", format: "number" },
  ] },
  inventory: { id: "inventory", title: "گزارش موجودی انبار", description: "کالاهای کم‌موجود و ارزش انبار.", dateRange: false, summary: [
    { key: "units", label: "کل موجودی", format: "number" }, { key: "cost_value", label: "ارزش انبار (خرید)", format: "toman" },
    { key: "retail_value", label: "ارزش انبار (فروش)", format: "toman" }, { key: "out_of_stock", label: "ناموجود", format: "number" }, { key: "low_stock", label: "کم‌موجود", format: "number" },
  ] },
  payments: { id: "payments", title: "گزارش پرداخت‌ها", description: "تراکنش‌ها به تفکیک درگاه و وضعیت.", summary: [{ key: "paid_amount", label: "مجموع پرداخت موفق", format: "toman" }] },
  orders: { id: "orders", title: "سفارش‌ها و استان‌ها", description: "وضعیت سفارش‌ها و فروش به تفکیک استان.", summary: [], statusDonut: true },
  returns: { id: "returns", title: "گزارش مرجوعی‌ها", description: "درخواست‌های مرجوعی بازه، مبلغ بازپرداخت‌شده و دلایل مرجوعی. فروش و سود سایر گزارش‌ها «خالص» و پس از کسر مرجوعی‌های بازپرداخت‌شده است.", summary: [
    { key: "requests", label: "درخواست‌ها", format: "number" }, { key: "open", label: "در جریان", format: "number" }, { key: "refunded", label: "بازپرداخت‌شده", format: "number" },
    { key: "rejected", label: "ردشده", format: "number" }, { key: "refunded_amount", label: "مجموع بازپرداخت", format: "toman" },
    { key: "returned_units", label: "تعداد کالای مرجوعی", format: "number" }, { key: "return_rate", label: "نرخ مرجوعی از فروش", format: "percent" },
  ] },
  tickets: { id: "tickets", title: "گزارش پشتیبانی", description: "حجم تیکت، سرعت پاسخ‌گویی و رضایت.", summary: [
    { key: "total", label: "تعداد تیکت", format: "number" }, { key: "avg_first_response_hours", label: "میانگین اولین پاسخ", format: "hours" },
    { key: "sla_breached", label: "نقض SLA", format: "number" }, { key: "avg_rating", label: "میانگین رضایت", format: "rating" },
  ], statusDonut: true },
};
