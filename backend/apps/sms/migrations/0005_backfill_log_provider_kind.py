from django.db import migrations

CONSOLE_TITLES = ("console", "کنسول (آزمایشی)")


def backfill(apps, schema_editor) -> None:
    log_model = apps.get_model("sms", "SmsLog")
    provider_model = apps.get_model("sms", "SmsProvider")
    log_model.objects.filter(provider__in=CONSOLE_TITLES, provider_kind="").update(provider_kind="console")
    for provider in provider_model.objects.all():
        log_model.objects.filter(provider=provider.title, provider_kind="").update(provider_kind=provider.kind)


class Migration(migrations.Migration):

    dependencies = [("sms", "0004_log_provider_kind_pattern")]

    operations = [migrations.RunPython(backfill, migrations.RunPython.noop)]
