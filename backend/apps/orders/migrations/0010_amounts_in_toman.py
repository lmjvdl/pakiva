from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("orders", "Order", ("items_total", "insurance_total", "shipping_cost", "total")),
    ("orders", "OrderItem", ("original_price", "unit_price", "cost_price", "insurance_cost")),
)


class Migration(migrations.Migration):

    dependencies = [("orders", "0009_order_address")]

    operations = [rial_to_toman(SPECS)]
