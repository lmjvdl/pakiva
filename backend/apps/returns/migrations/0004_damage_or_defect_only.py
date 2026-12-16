from django.db import migrations

from apps.returns.messages import DEFAULT_TERMS

ALLOWED_REASONS = ("کالا آسیب‌دیده یا شکسته رسیده است", "کالا معیوب است یا درست کار نمی‌کند")


def restrict(apps, schema_editor) -> None:
    ReturnPolicy = apps.get_model("returns", "ReturnPolicy")
    ReturnReason = apps.get_model("returns", "ReturnReason")
    ReturnPolicy.objects.update(terms=DEFAULT_TERMS)
    ReturnReason.objects.exclude(title__in=ALLOWED_REASONS).update(is_active=False)


class Migration(migrations.Migration):
    dependencies = [("returns", "0003_returns_amounts_in_toman")]
    operations = [migrations.RunPython(restrict, migrations.RunPython.noop)]
