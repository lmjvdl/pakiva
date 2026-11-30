from django.db import migrations, models

DEFAULT_OWNER = "فروشگاه"


def backfill(apps, schema_editor) -> None:
    """Historical lines were sold before owners existed, i.e. by the store itself."""
    apps.get_model("orders", "OrderItem").objects.filter(owner_name="").update(owner_name=DEFAULT_OWNER)


class Migration(migrations.Migration):

    dependencies = [("orders", "0002_order_order_status_paid_idx")]

    operations = [
        migrations.AddField("orderitem", "owner_name", models.CharField(blank=True, max_length=100)),
        migrations.RunPython(backfill, migrations.RunPython.noop),
    ]
