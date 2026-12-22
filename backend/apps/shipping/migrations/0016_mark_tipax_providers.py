from django.db import migrations


def mark(apps, schema_editor) -> None:
    """Flag the existing Tipax methods; nothing else about them (price, active state) changes."""
    apps.get_model("shipping", "ShippingProvider").objects.filter(title__contains="تیپاکس").update(is_tipax=True)


class Migration(migrations.Migration):
    dependencies = [("shipping", "0015_shippingprovider_is_tipax")]
    operations = [migrations.RunPython(mark, migrations.RunPython.noop)]
