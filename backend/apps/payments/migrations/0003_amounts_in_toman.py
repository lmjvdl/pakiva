from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("payments", "Payment", ("amount",)),
)


class Migration(migrations.Migration):

    dependencies = [("payments", "0002_gateway_test_mobiles")]

    operations = [rial_to_toman(SPECS)]
