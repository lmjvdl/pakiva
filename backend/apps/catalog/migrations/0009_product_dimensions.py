from django.core.validators import MinValueValidator
from django.db import migrations, models

# Temporary size given to products that existed before dimensions became mandatory.
LEGACY_LENGTH_CM, LEGACY_WIDTH_CM, LEGACY_HEIGHT_CM = 35, 25, 20


def dimension_field(default: int) -> models.PositiveSmallIntegerField:
    return models.PositiveSmallIntegerField(default=default, validators=[MinValueValidator(1)])


class Migration(migrations.Migration):
    dependencies = [("catalog", "0008_seed_colors")]

    operations = [
        migrations.AddField("product", "length_cm", dimension_field(LEGACY_LENGTH_CM), preserve_default=False),
        migrations.AddField("product", "width_cm", dimension_field(LEGACY_WIDTH_CM), preserve_default=False),
        migrations.AddField("product", "height_cm", dimension_field(LEGACY_HEIGHT_CM), preserve_default=False),
    ]
