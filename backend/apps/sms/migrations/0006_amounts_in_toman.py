from django.db import migrations
from django.db.models import F, Value
from django.db.models.functions import Replace


def unit_to_toman(apps, schema_editor) -> None:
    apps.get_model("sms", "SmsTemplate").objects.update(body=Replace(F("body"), Value("ریال"), Value("تومان")))


def unit_to_rial(apps, schema_editor) -> None:
    apps.get_model("sms", "SmsTemplate").objects.update(body=Replace(F("body"), Value("تومان"), Value("ریال")))


class Migration(migrations.Migration):

    dependencies = [("sms", "0005_backfill_log_provider_kind")]

    operations = [migrations.RunPython(unit_to_toman, unit_to_rial)]
