import django.db.models.deletion
from django.db import migrations, models

from apps.geo.services.matching import normalize_name


def link_locations(apps, schema_editor) -> None:
    """Match the legacy free-text origin to official divisions; an unmatched origin is cleared."""
    Origin = apps.get_model("shipping", "ShippingOrigin")
    Province = apps.get_model("geo", "Province")
    City = apps.get_model("geo", "City")
    provinces = {normalize_name(p.name): p.pk for p in Province.objects.all()}
    cities = {(c.province_id, normalize_name(c.name)): c.pk for c in City.objects.all()}
    for origin in Origin.objects.all():
        province_id = provinces.get(normalize_name(origin.province_name))
        city_id = cities.get((province_id, normalize_name(origin.city_name)))
        origin.province_id, origin.city_id = (province_id, city_id) if city_id else (None, None)
        origin.save(update_fields=["province", "city"])


class Migration(migrations.Migration):

    dependencies = [("shipping", "0001_initial"), ("geo", "0002_load_divisions")]

    operations = [
        migrations.RenameField("shippingorigin", "province", "province_name"),
        migrations.RenameField("shippingorigin", "city", "city_name"),
        migrations.AddField(
            "shippingorigin", "province",
            models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="geo.province"),
        ),
        migrations.AddField(
            "shippingorigin", "city",
            models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="geo.city"),
        ),
        migrations.RunPython(link_locations, migrations.RunPython.noop),
        migrations.RemoveField("shippingorigin", "province_name"),
        migrations.RemoveField("shippingorigin", "city_name"),
    ]
