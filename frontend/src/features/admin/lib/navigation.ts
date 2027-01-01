import { HandCoins, Warehouse, Calculator, BarChart3, FileText, MessagesSquare, Headset, LayoutDashboard, Package, Receipt, Settings, Megaphone, Store, TriangleAlert, ScrollText, type LucideIcon } from "lucide-react";

import type { Can } from "@/features/admin/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  /** Codename needed to open it; open to all staff when omitted. */
  permission?: string;
}

export interface NavGroup {
  label: string;
  icon: LucideIcon;
  /** A group with a single href renders as a direct link. */
  href?: string;
  permission?: string;
  items?: NavItem[];
}

export const adminNavigation: NavGroup[] = [
  { label: "داشبورد", icon: LayoutDashboard, href: "/admin" },
  { label: "فروش حضوری", icon: HandCoins, href: "/admin/inventory/counter", permission: "inventory.counter.sell" },
  {
    label: "کاتالوگ", icon: Package,
    items: [
      { href: "/admin/products", permission: "catalog.product.view", label: "محصولات" },
      { href: "/admin/categories", permission: "catalog.category.manage", label: "دسته‌بندی‌ها" },
      { href: "/admin/brands", permission: "brands.brand.view", label: "برندها" },
      { href: "/admin/colors", permission: "catalog.attribute.manage", label: "رنگ‌ها" },
      { href: "/admin/owners", permission: "owners.owner.view", label: "مالکان" },
      { href: "/admin/attributes", permission: "catalog.attribute.manage", label: "ویژگی‌ها" },
    ],
  },
  {
    label: "انبار", icon: Warehouse,
    items: [
      { href: "/admin/inventory/stock", permission: "inventory.stock.view", label: "موجودی کالاها" },
      { href: "/admin/inventory/movements", permission: "inventory.stock.view", label: "تاریخچه حرکات" },
      { href: "/admin/inventory/receipts", permission: "inventory.purchase.manage", label: "رسید ورود کالا" },
      { href: "/admin/inventory/stocktakes", permission: "inventory.stock.view", label: "انبارگردانی" },
      { href: "/admin/inventory/units", permission: "inventory.stock.view", label: "دستگاه‌های سریال‌دار" },
      { href: "/admin/inventory/suppliers", permission: "inventory.purchase.manage", label: "تأمین‌کنندگان" },
    ],
  },
  {
    label: "حسابداری", icon: Calculator,
    items: [
      { href: "/admin/accounting/guide", permission: "accounting.ledger.view", label: "راهنمای حسابداری" },
      { href: "/admin/treasury/vouchers", permission: "treasury.money.view", label: "دریافت و پرداخت" },
      { href: "/admin/treasury/cheques", permission: "treasury.money.view", label: "چک و سفته" },
      { href: "/admin/installments/contracts", permission: "installments.contract.view", label: "قراردادهای اقساطی" },
      { href: "/admin/installments/plans", permission: "installments.contract.view", label: "طرح‌های اقساطی" },
      { href: "/admin/treasury/parties", permission: "accounting.ledger.view", label: "طرف‌حساب‌ها" },
      { href: "/admin/treasury/cash-boxes", permission: "treasury.money.view", label: "صندوق‌ها" },
      { href: "/admin/treasury/bank-accounts", permission: "treasury.money.view", label: "حساب‌های بانکی" },
      { href: "/admin/treasury/pos-terminals", permission: "treasury.money.view", label: "کارتخوان‌ها" },
      { href: "/admin/treasury/reconciliation", permission: "treasury.money.view", label: "تطبیق بانکی" },
      { href: "/admin/accounting/entries", permission: "accounting.ledger.view", label: "اسناد حسابداری" },
      { href: "/admin/accounting/accounts", permission: "accounting.ledger.view", label: "سرفصل‌ها" },
      { href: "/admin/accounting/fiscal-years", permission: "accounting.ledger.view", label: "سال مالی" },
      { href: "/admin/accounting/trial-balance", permission: "accounting.ledger.view", label: "تراز آزمایشی" },
      { href: "/admin/accounting/reports", permission: "accounting.ledger.view", label: "گزارش‌های مالی" },
      { href: "/admin/accounting/posting-failures", permission: "accounting.ledger.view", label: "رویدادهای ثبت‌نشده" },
      { href: "/admin/accounting/tax", permission: "accounting.ledger.view", label: "مالیات" },
      { href: "/admin/accounting/store-profile", permission: "documents.profile.manage", label: "مشخصات فروشگاه (سربرگ)" },
    ],
  },
  {
    label: "فروش", icon: Receipt,
    items: [
      { href: "/admin/orders", permission: "orders.order.view", label: "سفارش‌ها" },
      { href: "/admin/returns", permission: "returns.request.view", label: "مرجوعی‌ها" },
      { href: "/admin/payments", permission: "payments.payment.view", label: "پرداخت‌ها" },
      { href: "/admin/users", permission: "accounts.user.view", label: "کاربران" },
    ],
  },
  {
    label: "پشتیبانی", icon: Headset,
    items: [
      { href: "/admin/tickets", permission: "tickets.ticket.view", label: "تیکت‌ها" },
      { href: "/admin/departments", permission: "tickets.department.manage", label: "دپارتمان‌ها" },
    ],
  },
  {
    label: "محتوا", icon: FileText,
    items: [
      { href: "/admin/articles", permission: "articles.article.view", label: "مقالات" },
      { href: "/admin/contact", permission: "contact.page.manage", label: "صفحه‌ی ارتباط با ما" },
      { href: "/admin/contact-types", permission: "contact.page.manage", label: "انواع راه‌های ارتباطی" },
      { href: "/admin/contact-groups", permission: "contact.page.manage", label: "گروه‌های ارتباط با ما" },
      { href: "/admin/banners", permission: "banners.banner.manage", label: "بنرهای صفحه اصلی" },
      { href: "/admin/home-sections", permission: "banners.banner.manage", label: "ردیف دسته‌ها در صفحه اصلی" },
    ],
  },
  {
    label: "تعامل با مشتریان", icon: MessagesSquare,
    items: [
      { href: "/admin/reviews", permission: "reviews.review.moderate", label: "دیدگاه و امتیاز محصولات" },
      { href: "/admin/buyer-photos", permission: "buyerphotos.photo.moderate", label: "تصاویر ارسالی خریداران" },
      { href: "/admin/questions", permission: "qa.question.moderate", label: "پرسش و پاسخ محصولات" },
      { href: "/admin/comments", permission: "comments.comment.moderate", label: "دیدگاه مقالات" },
      { href: "/admin/surveys", permission: "surveys.survey.manage", label: "نظرسنجی‌ها" },
      { href: "/admin/feedback", permission: "feedback.feedback.manage", label: "انتقادات و پیشنهادات" },
    ],
  },
  {
    label: "گزارش‌ها", icon: BarChart3,
    items: [
      { href: "/admin/reports/sales", permission: "reports.profit.view", label: "فروش و سود" },
      { href: "/admin/reports/products", permission: "reports.profit.view", label: "سود به تفکیک محصول" },
      { href: "/admin/reports/variants", permission: "reports.profit.view", label: "سود به تفکیک تنوع و رنگ" },
      { href: "/admin/reports/categories", permission: "reports.profit.view", label: "سود به تفکیک دسته" },
      { href: "/admin/reports/brands", permission: "reports.profit.view", label: "سود به تفکیک برند" },
      { href: "/admin/reports/owners", permission: "reports.profit.view", label: "سود به تفکیک مالک" },
      { href: "/admin/reports/discounts", permission: "reports.profit.view", label: "تخفیف‌ها" },
      { href: "/admin/reports/customers", permission: "reports.report.view", label: "مشتریان" },
      { href: "/admin/reports/inventory", permission: "reports.profit.view", label: "موجودی انبار" },
      { href: "/admin/reports/payments", permission: "reports.report.view", label: "پرداخت‌ها" },
      { href: "/admin/reports/orders", permission: "reports.report.view", label: "سفارش‌ها و استان‌ها" },
      { href: "/admin/reports/tickets", permission: "reports.report.view", label: "پشتیبانی" },
      { href: "/admin/reports/returns", permission: "reports.report.view", label: "مرجوعی‌ها" },
    ],
  },
  {
    label: "مارکت‌پلیس‌ها", icon: Store,
    items: [
      { href: "/admin/marketplaces", permission: "marketplace.marketplace.manage", label: "ترب، اسنپ و ..." },
      { href: "/admin/marketplace-logs/feed", permission: "marketplace.log.view", label: "لاگ دریافت فید" },
      { href: "/admin/marketplace-logs/push", permission: "marketplace.log.view", label: "لاگ وب‌هوک" },
    ],
  },
  {
    label: "بازاریابی", icon: Megaphone,
    items: [
      { href: "/admin/marketing/discount-codes", permission: "marketing.campaign.manage", label: "کدهای تخفیف" },
      { href: "/admin/marketing/campaigns", permission: "marketing.campaign.manage", label: "کمپین‌های پیامکی" },
    ],
  },
  { label: "خطاها", icon: TriangleAlert, href: "/admin/errors", permission: "errorlog.event.view" },
  { label: "گزارش فعالیت مدیران", icon: ScrollText, href: "/admin/audit", permission: "auditlog.action.view" },
  {
    label: "تنظیمات", icon: Settings,
    items: [
      { href: "/admin/settings/payment", permission: "payments.gateway.manage", label: "درگاه‌های پرداخت" },
      { href: "/admin/settings/sms", permission: "sms.provider.manage", label: "سرویس پیامک" },
      { href: "/admin/settings/sms-templates", permission: "sms.provider.manage", label: "قالب‌های پیامک" },
      { href: "/admin/settings/sms-recipients", permission: "sms.provider.manage", label: "پیامک مدیران" },
      { href: "/admin/settings/sms-logs", permission: "sms.log.view", label: "گزارش پیامک‌ها" },
      { href: "/admin/settings/shipping", permission: "shipping.provider.manage", label: "روش‌های ارسال" },
      { href: "/admin/settings/returns", permission: "returns.settings.manage", label: "قوانین مرجوعی" },
      { href: "/admin/roles", permission: "rbac.role.view", label: "نقش‌ها و دسترسی‌ها" },
    ],
  },
];

/** The menu of one staff member: only the pages they may open, and no group left without any. */
export function visibleNavigation(can: Can): NavGroup[] {
  return adminNavigation.flatMap((group) => {
    if (!group.items) return can(group.permission) ? [group] : [];
    const items = group.items.filter((item) => can(item.permission));
    return items.length > 0 ? [{ ...group, items }] : [];
  });
}

/** Codename that opens a pathname, taken from the menu entry it belongs to (sub-pages included). */
export function pagePermission(pathname: string): string | undefined {
  const entries = adminNavigation.flatMap((group): NavItem[] => (group.href ? [{ href: group.href, label: group.label, permission: group.permission }] : (group.items ?? [])));
  const matches = entries.filter(({ href }) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)));
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.permission;
}
