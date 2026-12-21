from django.db import migrations
from django.db.models import F

from apps.common.money_migration import RIALS_PER_TOMAN, rial_to_toman

PLAIN = (
    ("marketing", "DiscountCode", ("max_discount", "min_order_amount")),
    ("marketing", "DiscountRedemption", ("amount",)),
)


def fixed_codes_to_toman(apps, schema_editor) -> None:
    apps.get_model("marketing", "DiscountCode").objects.filter(kind="fixed").update(value=F("value") / RIALS_PER_TOMAN)


def fixed_codes_to_rial(apps, schema_editor) -> None:
    apps.get_model("marketing", "DiscountCode").objects.filter(kind="fixed").update(value=F("value") * RIALS_PER_TOMAN)


class Migration(migrations.Migration):

    dependencies = [("marketing", "0001_initial")]

    operations = [
        rial_to_toman(PLAIN),
        migrations.RunPython(fixed_codes_to_toman, fixed_codes_to_rial),
    ]
