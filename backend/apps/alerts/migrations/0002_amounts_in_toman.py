from django.db import migrations

from apps.common.money_migration import rial_to_toman

SPECS = (
    ("alerts", "ProductAlert", ("baseline_price",)),
)


class Migration(migrations.Migration):

    dependencies = [("alerts", "0001_initial")]

    operations = [rial_to_toman(SPECS)]
