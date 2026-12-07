import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("contact", "0004_seed_channel_types")]
    operations = [
        migrations.RemoveField(model_name="contactchannel", name="kind"),
        migrations.AlterField(
            model_name="contactchannel", name="type",
            field=models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="channels", to="contact.channeltype"),
        ),
    ]
