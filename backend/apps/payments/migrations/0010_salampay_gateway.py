from django.db import migrations, models

KINDS = [
    ("zarinpal", "زرین‌پال"), ("zibal", "زیبال"), ("digipay", "دیجی‌پی (اعتباری و اقساطی)"),
    ("salampay", "سلام‌پی"), ("fake", "درگاه آزمایشی"),
]
DESCRIPTION = "خرید اعتباری و اقساطی با سلام‌پی"
DETAILS = (
    "در صفحه‌ی سلام‌پی با شماره موبایل خود وارد می‌شوید یا همان‌جا ثبت‌نام می‌کنید.\n"
    "برای خرید اعتباری یا اقساطی باید در سلام‌پی اعتبار داشته باشید.\n"
    "شرایط و مبلغ بازپرداخت را پیش از تأیید نهایی در صفحه‌ی سلام‌پی می‌بینید."
)


def seed_salampay(apps, schema_editor) -> None:
    """Add the SalamPay gateway; customers only see it once its key is entered in the admin panel."""
    gateway_model = apps.get_model("payments", "PaymentGateway")
    if not gateway_model.objects.filter(kind="salampay").exists():
        gateway_model.objects.create(kind="salampay", title="سلام‌پی (اعتباری و اقساطی)", is_active=True, description=DESCRIPTION, details=DETAILS)


class Migration(migrations.Migration):
    dependencies = [("payments", "0009_gateway_default_texts")]
    operations = [
        migrations.AlterField(model_name="paymentgateway", name="kind", field=models.CharField(choices=KINDS, max_length=20)),
        migrations.RunPython(seed_salampay, migrations.RunPython.noop),
    ]
