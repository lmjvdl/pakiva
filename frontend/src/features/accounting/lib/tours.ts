import type { TourConfig } from "@/features/onboarding/lib/types";

export const contractsTour: TourConfig = {
  id: "accounting-contracts",
  steps: [
    { target: "contract-new", title: "فروش اقساطی", body: "مشتری، کالا، تعداد اقساط و پیش‌پرداخت را وارد کنید. برنامه‌ی اقساط و سود به‌صورت خودکار و دقیق محاسبه می‌شود و موجودی انبار هم کم می‌شود." },
    { target: "contracts-table", title: "قراردادها", body: "روی «جزئیات و اقساط» بزنید تا جدول اقساط را ببینید و از همان‌جا قسط دریافت کنید یا قرارداد را زودتر از موعد تسویه کنید." },
  ],
};

export const plansTour: TourConfig = {
  id: "accounting-plans",
  steps: [
    { target: "plan-new", title: "طرح اقساطی چیست؟", body: "یک طرح یعنی مجموعه‌ی شرایط ثابت: درصد سود ماهانه، حداقل پیش‌پرداخت، حداکثر تعداد اقساط و جریمه‌ی دیرکرد. یک‌بار می‌سازید و برای همه‌ی قراردادها استفاده می‌کنید." },
  ],
};

export const chequesTour: TourConfig = {
  id: "accounting-cheques",
  steps: [
    { target: "cheque-new", title: "ثبت چک یا سفته", body: "چکی که از مشتری گرفتید «دریافتی» و چکی که خودتان به تأمین‌کننده می‌دهید «پرداختی» است. با ثبت، سند حسابداری خودکار ساخته می‌شود." },
    { target: "cheques-table", title: "مراحل زندگی چک", body: "کنار هر چک فقط کارهای مجاز بعدی نمایش داده می‌شود؛ مثلاً چک «در دست» را می‌توان به بانک داد یا خرج کرد. «تاریخچه» همه‌ی تغییرها را نشان می‌دهد." },
  ],
};

export const vouchersTour: TourConfig = {
  id: "accounting-vouchers",
  steps: [
    { target: "voucher-new", title: "دریافت و پرداخت", body: "هر بار پولی وارد یا خارج می‌شود (از مشتری، به تأمین‌کننده، بین صندوق و بانک) یک سند اینجا ثبت کنید. حسابداری آن را خودکار انجام می‌دهد." },
    { target: "vouchers-table", title: "فهرست اسناد پول", body: "با فیلتر نوع، فقط دریافت‌ها یا پرداخت‌ها را ببینید. اشتباه را با «برگشت» اصلاح کنید؛ سند ثبت‌شده حذف نمی‌شود." },
  ],
};

export const entriesTour: TourConfig = {
  id: "accounting-entries",
  steps: [
    { target: "entry-new", title: "سند دستی", body: "فروش، دریافت و خرید خودکار سند می‌سازند. سند دستی فقط برای موارد خاص است؛ جمع بدهکار و بستانکار باید برابر باشد وگرنه ثبت نمی‌شود." },
    { target: "entries-table", title: "اصلاح اشتباه", body: "سند ثبت‌شده تغییر نمی‌کند. برای اصلاح روی سند بزنید و «برگشت سند» را انتخاب کنید تا سند معکوس ساخته شود." },
  ],
};

export const trialBalanceTour: TourConfig = {
  id: "accounting-trial-balance",
  steps: [
    { target: "trial-year", title: "انتخاب سال مالی", body: "گزارش برای یک سال مالی ساخته می‌شود؛ سال مورد نظر را انتخاب کنید." },
    { target: "trial-table", title: "تراز آزمایشی", body: "مانده‌ی هر سرفصل را نشان می‌دهد. اگر جمع بدهکار و بستانکار برابر نباشد، یعنی جایی خطا هست؛ در حالت عادی همیشه برابرند." },
  ],
};
