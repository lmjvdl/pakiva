from django.db import migrations

CARD_DETAILS = "مبلغ سفارش یک‌جا و با کارت بانکی پرداخت می‌شود.\nبعد از پرداخت موفق به سایت برمی‌گردید و سفارش ثبت می‌شود."
CARD = {"description": "پرداخت آنی با همه‌ی کارت‌های بانکی عضو شتاب", "details": CARD_DETAILS, "fee_note": ""}
DIGIPAY = {
    "description": "خرید اعتباری، اقساطی یا با کیف پول دیجی‌پی",
    "details": (
        "نوع پرداخت (اعتباری، اقساطی یا کیف پول) را در صفحه‌ی دیجی‌پی انتخاب می‌کنید.\n"
        "برای خرید اعتباری یا اقساطی باید در دیجی‌پی اعتبار فعال داشته باشید.\n"
        "شرایط و مبلغ بازپرداخت را پیش از تأیید نهایی در صفحه‌ی دیجی‌پی می‌بینید."
    ),
    "fee_note": (
        "دیجی‌پی بابت پرداخت‌های اعتباری و اقساطی از فروشگاه کارمزد می‌گیرد و این مبلغ به قیمت کالاها اضافه می‌شود. "
        "هزینه‌ی ارسال در محاسبه‌ی کارمزد حساب نمی‌شود."
    ),
}
TEXTS = {"zarinpal": CARD, "zibal": CARD, "sadad": CARD, "digipay": DIGIPAY}


def fill_texts(apps, schema_editor) -> None:
    """Give existing gateways their checkout texts; anything already written is kept."""
    gateway_model = apps.get_model("payments", "PaymentGateway")
    for kind, texts in TEXTS.items():
        for field, text in texts.items():
            gateway_model.objects.filter(kind=kind, **{field: ""}).update(**{field: text})


class Migration(migrations.Migration):
    dependencies = [("payments", "0008_gateway_texts")]
    operations = [migrations.RunPython(fill_texts, migrations.RunPython.noop)]
