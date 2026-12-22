from django.db import migrations, models

KINDS = [
    ("zarinpal", "زرین‌پال"), ("zibal", "زیبال"), ("digipay", "دیجی‌پی (اعتباری و اقساطی)"),
    ("salampay", "سلام‌پی"), ("fake", "درگاه آزمایشی"),
]
DETAILS = "بعد از تأیید سفارش به صفحه‌ی امن سلام‌پی منتقل می‌شوید.\nبعد از پرداخت موفق به سایت برمی‌گردید و سفارش ثبت می‌شود."


def seed_salampay(apps, schema_editor) -> None:
    """Add the SalamPay gateway; customers only see it once its key is entered in the admin panel."""
    gateway_model = apps.get_model("payments", "PaymentGateway")
    if not gateway_model.objects.filter(kind="salampay").exists():
        gateway_model.objects.create(kind="salampay", title="سلام‌پی", is_active=True, description="پرداخت امن از طریق سلام‌پی", details=DETAILS)


class Migration(migrations.Migration):
    dependencies = [("payments", "0009_gateway_default_texts")]
    operations = [
        migrations.AlterField(model_name="paymentgateway", name="kind", field=models.CharField(choices=KINDS, max_length=20)),
        migrations.RunPython(seed_salampay, migrations.RunPython.noop),
    ]
