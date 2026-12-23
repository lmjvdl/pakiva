from django.db import migrations

from apps.sms.default_templates import DEFAULT_TEMPLATES

KEY = "order_refunded"


def seed_template(apps, schema_editor) -> None:
    title, audience, body = DEFAULT_TEMPLATES[KEY]
    apps.get_model("sms", "SmsTemplate").objects.get_or_create(key=KEY, defaults={"title": title, "audience": audience, "body": body})


class Migration(migrations.Migration):

    dependencies = [("sms", "0007_order_shipped_tracking_link")]

    operations = [migrations.RunPython(seed_template, migrations.RunPython.noop)]
