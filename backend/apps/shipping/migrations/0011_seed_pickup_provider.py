from django.db import migrations


def add_pickup(apps, schema_editor) -> None:
    provider = apps.get_model("shipping", "ShippingProvider")
    provider.objects.get_or_create(kind="pickup", defaults={"title": "تحویل حضوری از فروشگاه", "is_active": True})


class Migration(migrations.Migration):
    dependencies = [("shipping", "0010_in_store_pickup")]
    operations = [migrations.RunPython(add_pickup, migrations.RunPython.noop)]
