import django.db.models.deletion
from django.db import migrations, models

from apps.geo.services.matching import normalize_name


def link_locations(apps, schema_editor) -> None:
    """Match legacy free-text names to official divisions; addresses that cannot be matched are removed."""
    Address = apps.get_model("accounts", "Address")
    Province = apps.get_model("geo", "Province")
    City = apps.get_model("geo", "City")
    provinces = {normalize_name(p.name): p.pk for p in Province.objects.all()}
    cities = {(c.province_id, normalize_name(c.name)): c.pk for c in City.objects.all()}
    for address in Address.objects.all():
        province_id = provinces.get(normalize_name(address.province_name))
        city_id = cities.get((province_id, normalize_name(address.city_name)))
        if province_id and city_id:
            address.province_id, address.city_id = province_id, city_id
            address.save(update_fields=["province", "city"])
        else:
            address.delete()


class Migration(migrations.Migration):

    dependencies = [("accounts", "0002_address"), ("geo", "0002_load_divisions")]

    operations = [
        migrations.RenameField("address", "province", "province_name"),
        migrations.RenameField("address", "city", "city_name"),
        migrations.AddField(
            "address", "province",
            models.ForeignKey(null=True, on_delete=django.db.models.deletion.PROTECT, related_name="+", to="geo.province"),
        ),
        migrations.AddField(
            "address", "city",
            models.ForeignKey(null=True, on_delete=django.db.models.deletion.PROTECT, related_name="+", to="geo.city"),
        ),
        migrations.RunPython(link_locations, migrations.RunPython.noop),
        migrations.AlterField(
            "address", "province",
            models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="+", to="geo.province"),
        ),
        migrations.AlterField(
            "address", "city",
            models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="+", to="geo.city"),
        ),
        migrations.RemoveField("address", "province_name"),
        migrations.RemoveField("address", "city_name"),
    ]
