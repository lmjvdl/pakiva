from django.db import migrations

from apps.geo.services.loader import load_divisions


def load(apps, schema_editor) -> None:
    load_divisions(apps.get_model("geo", "Province"), apps.get_model("geo", "County"), apps.get_model("geo", "City"))


class Migration(migrations.Migration):

    dependencies = [("geo", "0001_initial")]

    operations = [migrations.RunPython(load, migrations.RunPython.noop)]
