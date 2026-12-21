from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [("shipping", "0013_seed_freight_and_notes")]

    operations = [
        migrations.AddField(
            model_name="shippingprovider",
            name="tracking_url_template",
            field=models.CharField(blank=True, max_length=300, help_text="Carrier tracking page; {code} is replaced by the tracking code."),
        ),
    ]
