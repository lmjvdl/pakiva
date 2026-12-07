import { MessagesSquare } from "lucide-react";
import Link from "next/link";

/** Closing call to action for questions that need a tracked answer. */
export function ContactTicketCta() {
  return (
    <section className="flex flex-col items-start gap-4 rounded-card bg-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-fg shadow-card">
          <MessagesSquare aria-hidden className="size-7" />
        </span>
        <div>
          <h2 className="text-lg font-black">سؤال یا مشکلی دارید؟</h2>
          <p className="text-sm leading-7 text-fg-muted">تیکت پشتیبانی ثبت کنید تا کارشناسان ما با پیگیری کامل به شما پاسخ بدهند.</p>
        </div>
      </div>
      <Link href="/tickets/new" className="transition-smooth flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-fg shadow-card hover:bg-primary-strong">
        ثبت تیکت پشتیبانی
      </Link>
    </section>
  );
}
