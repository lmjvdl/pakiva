from django.db import migrations

REASONS = [
    ("کالا آسیب‌دیده یا شکسته رسیده است", "store", True),
    ("کالا معیوب است یا درست کار نمی‌کند", "store", True),
    ("کالای اشتباه برایم ارسال شده است", "store", True),
    ("کالا با توضیحات یا تصاویر سایت مطابقت ندارد", "store", False),
    ("از خرید منصرف شده‌ام", "customer", False),
    ("ظرفیت یا اندازه‌ی کالا مناسب نیازم نیست", "customer", False),
]

SMS_TEMPLATES = {
    "return_requested": ("ثبت درخواست مرجوعی", "درخواست مرجوعی {return_number} برای سفارش {order_number} ثبت شد. نتیجه‌ی بررسی را پیامک می‌کنیم."),
    "return_approved": ("تأیید مرجوعی", "درخواست مرجوعی {return_number} تأیید شد. برای دیدن نحوه‌ی ارسال کالا وارد حساب خود شوید."),
    "return_rejected": ("رد مرجوعی", "درخواست مرجوعی {return_number} پذیرفته نشد. دلیل را در حساب کاربری خود ببینید."),
    "return_received": ("دریافت کالای مرجوعی", "کالای مرجوعی {return_number} به دست ما رسید و بررسی شد. بازپرداخت در حال انجام است."),
    "return_refunded": ("بازپرداخت مرجوعی", "مبلغ {amount} ریال بابت مرجوعی {return_number} به حساب شما بازگردانده شد."),
}


def seed(apps, schema_editor) -> None:
    ReturnPolicy = apps.get_model("returns", "ReturnPolicy")
    ReturnReason = apps.get_model("returns", "ReturnReason")
    SmsTemplate = apps.get_model("sms", "SmsTemplate")
    if not ReturnPolicy.objects.exists():
        ReturnPolicy.objects.create()
    if not ReturnReason.objects.exists():
        ReturnReason.objects.bulk_create(
            [ReturnReason(title=title, fault=fault, requires_photo=photo, sort_order=index) for index, (title, fault, photo) in enumerate(REASONS)]
        )
    for key, (title, body) in SMS_TEMPLATES.items():
        SmsTemplate.objects.get_or_create(key=key, defaults={"title": title, "body": body})


class Migration(migrations.Migration):
    dependencies = [("returns", "0001_initial"), ("sms", "0001_initial")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
