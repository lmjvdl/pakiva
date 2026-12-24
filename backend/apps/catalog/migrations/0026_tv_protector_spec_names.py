from django.db import migrations

from apps.catalog.services.tv_protector_specs import rename_protector_specs


def rename(apps, schema_editor) -> None:
    model = lambda name: apps.get_model("catalog", name).objects  # noqa: E731
    rename_protector_specs(model("AttributeDefinition"), model("Product"), model("ProductAttributeValue"))


class Migration(migrations.Migration):
    """0024 reused two older attributes with other names; the rows belong under "material" and "thickness"."""

    dependencies = [("catalog", "0025_dsp_in_english")]

    operations = [migrations.RunPython(rename, migrations.RunPython.noop)]
