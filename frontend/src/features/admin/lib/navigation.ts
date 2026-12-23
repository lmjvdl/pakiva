import { Warehouse, Calculator, BarChart3, FileText, MessagesSquare, Headset, LayoutDashboard, Package, Receipt, Settings, Megaphone, Store, TriangleAlert, ScrollText, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
}

export interface NavGroup {
  label: string;
  icon: LucideIcon;
  /** A group with a single href renders as a direct link. */
  href?: string;
  items?: NavItem[];
}

export const adminNavigation: NavGroup[] = [
  { label: "داشبورد", icon: LayoutDashboard, href: "/admin" },
  {
    label: "کاتالوگ", icon: Package,
    items: [
      { href: "/admin/products", label: "محصولات" },
      { href: "/admin/categories", label: "دسته‌بندی‌ها" },
      { href: "/admin/brands", label: "برندها" },
      { href: "/admin/colors", label: "رنگ‌ها" },
      { href: "/admin/owners", label: "مالکان" },
      { href: "/admin/attributes", label: "ویژگی‌ها" },
    ],
  },
  {
    label: "انبار", icon: Warehouse,
    items: [
      { href: "/admin/inventory/counter", label: "فروش حضوری" },
      { href: "/admin/inventory/stock", label: "موجودی کالاها" },
      { href: "/admin/inventory/movements", label: "تاریخچه حرکات" },
      { href: "/admin/inventory/receipts", label: "رسید ورود کالا" },
      { href: "/admin/inventory/stocktakes", label: "انبارگردانی" },
      { href: "/admin/inventory/units", label: "دستگاه‌های سریال‌دار" },
      { href: "/admin/inventory/suppliers", label: "تأمین‌کنندگان" },
    ],
  },
  {
    label: "حسابداری", icon: Calculator,
    items: [
      { href: "/admin/accounting/guide", label: "راهنمای حسابداری" },
      { href: "/admin/treasury/vouchers", label: "دریافت و پرداخت" },
      { href: "/admin/treasury/cheques", label: "چک و سفته" },
      { href: "/admin/installments/contracts", label: "قراردادهای اقساطی" },
      { href: "/admin/installments/plans", label: "طرح‌های اقساطی" },
      { href: "/admin/treasury/parties", label: "طرف‌حساب‌ها" },
      { href: "/admin/treasury/cash-boxes", label: "صندوق‌ها" },
      { href: "/admin/treasury/bank-accounts", label: "حساب‌های بانکی" },
      { href: "/admin/treasury/pos-terminals", label: "کارتخوان‌ها" },
      { href: "/admin/treasury/reconciliation", label: "تطبیق بانکی" },
      { href: "/admin/accounting/entries", label: "اسناد حسابداری" },
      { href: "/admin/accounting/accounts", label: "سرفصل‌ها" },
      { href: "/admin/accounting/fiscal-years", label: "سال مالی" },
      { href: "/admin/accounting/trial-balance", label: "تراز آزمایشی" },
      { href: "/admin/accounting/reports", label: "گزارش‌های مالی" },
      { href: "/admin/accounting/posting-failures", label: "رویدادهای ثبت‌نشده" },
      { href: "/admin/accounting/tax", label: "مالیات" },
      { href: "/admin/accounting/store-profile", label: "مشخصات فروشگاه (سربرگ)" },
    ],
  },
  {
    label: "فروش", icon: Receipt,
    items: [
      { href: "/admin/orders", label: "سفارش‌ها" },
      { href: "/admin/returns", label: "مرجوعی‌ها" },
      { href: "/admin/payments", label: "پرداخت‌ها" },
      { href: "/admin/users", label: "کاربران" },
    ],
  },
  {
    label: "پشتیبانی", icon: Headset,
    items: [
      { href: "/admin/tickets", label: "تیکت‌ها" },
      { href: "/admin/departments", label: "دپارتمان‌ها" },
    ],
  },
  {
    label: "محتوا", icon: FileText,
    items: [
      { href: "/admin/articles", label: "مقالات" },
      { href: "/admin/contact", label: "صفحه‌ی ارتباط با ما" },
      { href: "/admin/contact-types", label: "انواع راه‌های ارتباطی" },
      { href: "/admin/contact-groups", label: "گروه‌های ارتباط با ما" },
      { href: "/admin/banners", label: "بنرهای صفحه اصلی" },
      { href: "/admin/home-sections", label: "ردیف دسته‌ها در صفحه اصلی" },
    ],
  },
  {
    label: "تعامل با مشتریان", icon: MessagesSquare,
    items: [
      { href: "/admin/reviews", label: "دیدگاه و امتیاز محصولات" },
      { href: "/admin/buyer-photos", label: "تصاویر ارسالی خریداران" },
      { href: "/admin/questions", label: "پرسش و پاسخ محصولات" },
      { href: "/admin/comments", label: "دیدگاه مقالات" },
      { href: "/admin/surveys", label: "نظرسنجی‌ها" },
      { href: "/admin/feedback", label: "انتقادات و پیشنهادات" },
    ],
  },
  {
    label: "گزارش‌ها", icon: BarChart3,
    items: [
      { href: "/admin/reports/sales", label: "فروش و سود" },
      { href: "/admin/reports/products", label: "سود به تفکیک محصول" },
      { href: "/admin/reports/variants", label: "سود به تفکیک تنوع و رنگ" },
      { href: "/admin/reports/categories", label: "سود به تفکیک دسته" },
      { href: "/admin/reports/brands", label: "سود به تفکیک برند" },
      { href: "/admin/reports/owners", label: "سود به تفکیک مالک" },
      { href: "/admin/reports/discounts", label: "تخفیف‌ها" },
      { href: "/admin/reports/customers", label: "مشتریان" },
      { href: "/admin/reports/inventory", label: "موجودی انبار" },
      { href: "/admin/reports/payments", label: "پرداخت‌ها" },
      { href: "/admin/reports/orders", label: "سفارش‌ها و استان‌ها" },
      { href: "/admin/reports/tickets", label: "پشتیبانی" },
      { href: "/admin/reports/returns", label: "مرجوعی‌ها" },
    ],
  },
  {
    label: "مارکت‌پلیس‌ها", icon: Store,
    items: [
      { href: "/admin/marketplaces", label: "ترب، اسنپ و ..." },
      { href: "/admin/marketplace-logs/feed", label: "لاگ دریافت فید" },
      { href: "/admin/marketplace-logs/push", label: "لاگ وب‌هوک" },
    ],
  },
  {
    label: "بازاریابی", icon: Megaphone,
    items: [
      { href: "/admin/marketing/discount-codes", label: "کدهای تخفیف" },
      { href: "/admin/marketing/campaigns", label: "کمپین‌های پیامکی" },
    ],
  },
  { label: "خطاها", icon: TriangleAlert, href: "/admin/errors" },
  { label: "گزارش فعالیت مدیران", icon: ScrollText, href: "/admin/audit" },
  {
    label: "تنظیمات", icon: Settings,
    items: [
      { href: "/admin/settings/payment", label: "درگاه‌های پرداخت" },
      { href: "/admin/settings/sms", label: "سرویس پیامک" },
      { href: "/admin/settings/sms-templates", label: "قالب‌های پیامک" },
      { href: "/admin/settings/sms-recipients", label: "پیامک مدیران" },
      { href: "/admin/settings/sms-logs", label: "گزارش پیامک‌ها" },
      { href: "/admin/settings/shipping", label: "روش‌های ارسال" },
      { href: "/admin/settings/returns", label: "قوانین مرجوعی" },
      { href: "/admin/roles", label: "نقش‌ها و دسترسی‌ها" },
    ],
  },
];
