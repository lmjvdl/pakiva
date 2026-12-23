from django.db import migrations

from apps.catalog.services.glance_specs import GlanceMover


def move_tables(apps, schema_editor) -> None:
    """Specs live in one place, the attributes table; the hand-written table inside descriptions goes away."""
    model = lambda name: apps.get_model("catalog", name).objects  # noqa: E731
    mover = GlanceMover(model("AttributeDefinition"), model("AttributeOption"), model("ProductAttributeValue"))
    for product in model("Product").filter(description__contains="مشخصات در یک نگاه"):
        mover.move(product)


class Migration(migrations.Migration):

    dependencies = [("catalog", "0022_drop_no_warranty_text")]

    operations = [migrations.RunPython(move_tables, migrations.RunPython.noop)]
