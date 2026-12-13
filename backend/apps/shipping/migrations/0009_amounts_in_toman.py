from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("shipping", "ShippingProvider", ("base_cost", "per_kg_cost", "free_over", "fallback_cost")),
    ("shipping", "Shipment", ("carrier_cost",)),
)


class Migration(migrations.Migration):

    dependencies = [("shipping", "0008_pay_on_delivery")]

    operations = [rial_to_toman(SPECS)]
