from django.db import migrations

from apps.accounting.default_chart import DEFAULT_CHART


def seed_chart(apps, schema_editor) -> None:
    Account = apps.get_model("accounting", "Account")
    parent_codes = {parent for _, _, parent, *_ in DEFAULT_CHART if parent}
    by_code: dict[str, object] = {}
    for code, name, parent, kind, nature, system in DEFAULT_CHART:
        by_code[code] = Account.objects.create(
            code=code, name=name, parent=by_code.get(parent) if parent else None, kind=kind, nature=nature,
            is_postable=code not in parent_codes, is_system=system,
        )


class Migration(migrations.Migration):
    dependencies = [("accounting", "0001_initial")]
    operations = [migrations.RunPython(seed_chart, migrations.RunPython.noop)]
