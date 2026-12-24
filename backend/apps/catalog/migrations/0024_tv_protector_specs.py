from django.db import migrations

from apps.catalog.services.tv_protector_specs import add_protector_specs


def add_specs(apps, schema_editor) -> None:
    model = lambda name: apps.get_model("catalog", name).objects  # noqa: E731
    add_protector_specs(model("AttributeDefinition"), model("Product"), model("ProductAttributeValue"))


class Migration(migrations.Migration):

    dependencies = [("catalog", "0023_glance_table_to_attributes")]

    operations = [migrations.RunPython(add_specs, migrations.RunPython.noop)]
