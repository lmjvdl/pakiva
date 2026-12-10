"""Starter SMS templates. Created by a data migration and `seed_defaults`; editable from the admin panel afterwards."""

CUSTOMER = "customer"
ADMIN = "admin"

# key -> (title, audience, body)
DEFAULT_TEMPLATES: dict[str, tuple[str, str, str]] = {
    "otp_login": ("کد ورود", CUSTOMER, "کد ورود شما به هوم‌پلاس: {code}"),
    "order_paid": ("پرداخت موفق", CUSTOMER, "سفارش {order_number} با مبلغ {total} ریال ثبت شد. از خرید شما سپاسگزاریم."),
    "order_shipped": ("ارسال سفارش", CUSTOMER, "سفارش {order_number} ارسال شد. کد رهگیری: {tracking_code}"),
    "ticket_reply": ("پاسخ تیکت", CUSTOMER, "پشتیبانان به تیکت {ticket_number} شما پاسخ دادند. برای مشاهده وارد حساب خود شوید."),
    "feedback_reply": ("پاسخ به انتقاد و پیشنهاد", CUSTOMER, "پیام شما با کد {code} بررسی و پاسخ داده شد. برای مشاهده‌ی پاسخ وارد حساب خود شوید."),
    "back_in_stock": ("خبرم کن: کالا موجود شد", CUSTOMER, "کالای «{product}» دوباره موجود شد. {link}"),
    "price_drop": ("خبرم کن: کاهش قیمت", CUSTOMER, "قیمت «{product}» کاهش یافت و اکنون {price} ریال است. {link}"),
    "ticket_created_admin": ("تیکت جدید (مدیران)", ADMIN, "تیکت جدید {ticket_number} با موضوع «{subject}» ثبت شد."),
    "order_paid_admin": ("سفارش پرداخت‌شده (مدیران)", ADMIN, "سفارش جدید {order_number} به مبلغ {total} ریال پرداخت شد."),
    "low_stock_admin": ("کمبود موجودی (مدیران)", ADMIN, "موجودی «{product}» به {stock} عدد رسید."),
    "out_of_stock_admin": ("اتمام موجودی (مدیران)", ADMIN, "«{product}» ناموجود شد."),
    "error_admin": ("خطای سرویس بیرونی (مدیران)", ADMIN, "خطا در {source}: {operation}. جزئیات در بخش خطاها."),
    "admin_login_locked": ("قفل ورود مدیر (مدیران)", ADMIN, "چند ورود ناموفق پیاپی به پنل مدیریت با نام کاربری {username} از آی‌پی {ip} ثبت و ورود موقتاً قفل شد."),
}
