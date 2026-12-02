from django.db import migrations


class Migration(migrations.Migration):
    """Formerly seeded a fixed brand list; brands are now managed only from the admin panel."""

    dependencies = [("brands", "0002_alter_brand_icon"), ("catalog", "0008_seed_colors")]
    operations = []
