from django.db import migrations

FREIGHT_TITLE = "باربری (هماهنگی تلفنی)"
FREIGHT_NOTE = (
    "این کالا حجیم و سنگین است و با باربری ارسال می‌شود. نرخ باربری هر بار باید همان لحظه از باربری گرفته شود، "
    "برای همین هزینه‌ی ارسال را در سایت نزده‌ایم و مبلغی هم بابت آن در این سفارش حساب نمی‌شود. "
    "قبل یا بعد از ثبت سفارش با ما تماس بگیرید تا هزینه‌ی حمل را اعلام کنیم و ارسال را هماهنگ کنیم. "
    "هزینه‌ی باربری جدا از مبلغ سفارش و طبق نرخ همان روز پرداخت می‌شود."
)
PAY_ON_DELIVERY_NOTE = "کرایه‌ی ارسال در مبلغ این سفارش حساب نشده است و موقع تحویل بسته مستقیم به پیک پرداخت می‌شود."


def seed(apps, schema_editor) -> None:
    provider = apps.get_model("shipping", "ShippingProvider")
    provider.objects.filter(pay_on_delivery=True, description="").update(description=PAY_ON_DELIVERY_NOTE)
    provider.objects.get_or_create(kind="freight", defaults={"title": FREIGHT_TITLE, "description": FREIGHT_NOTE, "is_active": True})


class Migration(migrations.Migration):
    dependencies = [("shipping", "0012_shippingprovider_description_and_more")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
