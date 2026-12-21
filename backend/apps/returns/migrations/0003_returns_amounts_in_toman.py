from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("returns", "ReturnRequest", ("items_refund", "shipping_refund", "adjustment", "refund_amount")),
    ("returns", "ReturnItem", ("unit_price", "insurance_cost")),
)


class Migration(migrations.Migration):

    dependencies = [("returns", "0002_default_reasons_and_sms")]

    operations = [rial_to_toman(SPECS)]
