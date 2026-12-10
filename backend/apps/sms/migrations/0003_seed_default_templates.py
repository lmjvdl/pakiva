from django.db import migrations

from apps.sms.default_templates import DEFAULT_TEMPLATES


def seed_templates(apps, schema_editor) -> None:
    template_model = apps.get_model("sms", "SmsTemplate")
    for key, (title, audience, body) in DEFAULT_TEMPLATES.items():
        template_model.objects.get_or_create(key=key, defaults={"title": title, "audience": audience, "body": body})


class Migration(migrations.Migration):

    dependencies = [("sms", "0002_ippanel_patterns_admin_recipients")]

    operations = [migrations.RunPython(seed_templates, migrations.RunPython.noop)]
