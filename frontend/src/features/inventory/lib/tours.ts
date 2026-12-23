import type { TourConfig } from "@/features/onboarding/lib/types";

export const stockTour: TourConfig = {
  id: "inventory-stock",
  steps: [
    { target: "stock-overview", title: "نمای کلی انبار", body: "اینجا تعداد کل کالاها، ارزش موجودی و تعداد کالاهای ناموجود یا کم‌موجود را یک‌جا می‌بینید." },
    { target: "stock-filters", title: "جستجو و فیلتر", body: "کالا را با نام یا کد پیدا کنید و فقط کالاهای ناموجود یا کم‌موجود را ببینید." },
    { target: "stock-adjust", title: "تعدیل موجودی", body: "برای ثبت خرابی، مفقودی، مرجوعی یا اصلاح تعداد از این دکمه استفاده کنید. هر تغییر با دلیل و نام شما ثبت می‌شود." },
    { target: "stock-reorder", title: "حد سفارش", body: "برای هر کالا تعیین کنید موجودی از چه عددی کمتر شد به شما هشدار بدهیم." },
    { target: "stock-audit", title: "بررسی همخوانی", body: "این ابزار بررسی می‌کند موجودی هر کالا با تاریخچه حرکاتش یکی باشد و در صورت اختلاف آن را اصلاح می‌کند." },
  ],
};

export const movementsTour: TourConfig = {
  id: "inventory-movements",
  steps: [
    { target: "movements-filters", title: "تاریخچه‌ی کامل", body: "هر تغییر موجودی (فروش، ورود کالا، تعدیل، انبارگردانی) اینجا ثبت می‌شود و قابل ویرایش یا حذف نیست." },
    { target: "movements-table", title: "خواندن جدول", body: "ستون «تغییر» افزایش یا کاهش را نشان می‌دهد و ستون «موجودی پس از» تعداد باقی‌مانده بعد از همان حرکت است." },
  ],
};

export const receiptsTour: TourConfig = {
  id: "inventory-receipts",
  steps: [
    { target: "receipt-new", title: "ثبت رسید ورود کالا", body: "وقتی کالا از تأمین‌کننده رسید، یک رسید بسازید و کالاها، تعداد و قیمت خرید را وارد کنید." },
    { target: "receipts-table", title: "پیش‌نویس و تأیید", body: "رسید تا وقتی تأیید نشده پیش‌نویس است و موجودی را تغییر نمی‌دهد. با تأیید، موجودی افزایش می‌یابد و قیمت خرید کالا به‌روز می‌شود." },
  ],
};

export const stocktakesTour: TourConfig = {
  id: "inventory-stocktakes",
  steps: [
    { target: "stocktake-new", title: "شروع انبارگردانی", body: "یک شمارش جدید بسازید؛ می‌توانید آن را به یک دسته یا برند محدود کنید. موجودی مورد انتظار همان لحظه ثبت می‌شود." },
    { target: "stocktakes-table", title: "پیگیری شمارش", body: "هر ردیف را باز کنید تا تعداد واقعی را وارد کنید. در پایان با «اعمال اختلاف‌ها» فقط تفاوت‌ها در موجودی ثبت می‌شود." },
  ],
};

export const stocktakeCountTour: TourConfig = {
  id: "inventory-stocktake-count",
  steps: [
    { target: "count-input", title: "ورود تعداد شمارش‌شده", body: "تعداد واقعی روی قفسه را وارد کنید. ردیف‌هایی که نمی‌شمارید دست‌نخورده می‌مانند." },
    { target: "count-save", title: "ذخیره‌ی شمارش‌ها", body: "می‌توانید شمارش را چند بار و در چند نوبت ذخیره کنید و بعداً ادامه دهید." },
    { target: "count-apply", title: "اعمال اختلاف‌ها", body: "وقتی شمارش تمام شد، این دکمه فقط اختلاف‌ها را در موجودی ثبت می‌کند. فروش‌های حین شمارش از بین نمی‌رود." },
  ],
};

export const suppliersTour: TourConfig = {
  id: "inventory-suppliers",
  steps: [
    { target: "supplier-new", title: "تأمین‌کنندگان", body: "نام فروشنده‌هایی که از آن‌ها کالا می‌خرید را اینجا ثبت کنید تا هنگام ثبت رسید ورود کالا انتخاب شوند." },
  ],
};

export const counterTour: TourConfig = {
  id: "inventory-counter",
  steps: [
    { target: "counter-search", title: "کالا را پیدا کنید", body: "نام یا کد کالا را بنویسید. بدون نوشتن، پرفروش‌ترین کالاها پایین نمایش داده می‌شوند." },
    { target: "counter-results", title: "فروش حضوری با یک لمس", body: "روی کالا بزنید تا تنوع‌ها و رنگ‌ها باز شود. اول تنوع (مثلاً مدل) و بعد رنگ را انتخاب کنید؛ دکمه‌ی «فروختم» یک عدد از موجودی کم می‌کند؛ اگر بیشتر فروختید اول تعداد را زیاد کنید. اگر اشتباه شد، دکمه‌ی «برگردان» پایین صفحه آن را برمی‌گرداند." },
  ],
};
