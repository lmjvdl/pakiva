from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("catalog", "Product", ("price", "cost_price", "insurance_cost")),
    ("catalog", "ProductVariant", ("price_delta", "cost_delta")),
)


class Migration(migrations.Migration):

    dependencies = [("catalog", "0014_product_image_kind")]

    operations = [rial_to_toman(SPECS)]
