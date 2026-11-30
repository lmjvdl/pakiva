import django.db.models.deletion
from django.db import migrations, models

DEFAULT_OWNER = "فروشگاه"


def assign_default_owner(apps, schema_editor) -> None:
    """Existing products belong to the store itself until an admin reassigns them."""
    Owner = apps.get_model("owners", "Owner")
    Product = apps.get_model("catalog", "Product")
    if Product.objects.exists():
        owner, _ = Owner.objects.get_or_create(name=DEFAULT_OWNER)
        Product.objects.update(owner=owner)


class Migration(migrations.Migration):

    dependencies = [("catalog", "0004_trigram_search_indexes"), ("owners", "0001_initial")]

    operations = [
        migrations.AddField(
            "product", "owner",
            models.ForeignKey(null=True, on_delete=django.db.models.deletion.PROTECT, related_name="products", to="owners.owner"),
        ),
        migrations.RunPython(assign_default_owner, migrations.RunPython.noop),
        migrations.AlterField(
            "product", "owner",
            models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="products", to="owners.owner"),
        ),
    ]
