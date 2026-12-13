from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("inventory", "StockMovement", ("unit_cost",)),
    ("inventory", "InStoreSale", ("original_price", "unit_price", "cost_price")),
    ("inventory", "StockReceiptLine", ("unit_cost",)),
)


class Migration(migrations.Migration):

    dependencies = [("inventory", "0004_in_store_sale")]

    operations = [rial_to_toman(SPECS)]
