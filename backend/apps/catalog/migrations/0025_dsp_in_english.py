from django.db import migrations

from apps.catalog.services.dsp_name import rename_dsp

# Everything the shop writes or copies from products. What customers wrote and the logs stay as they were.
APPS = ("brands", "catalog", "inventory", "articles", "banners", "marketing", "contact", "accounting")
SNAPSHOTS = (("orders", "OrderItem"), ("returns", "ReturnItem"))


def rename(apps, schema_editor) -> None:
    models = [model for label in APPS for model in apps.get_app_config(label).get_models()]
    for model in (*models, *(apps.get_model(*path) for path in SNAPSHOTS)):
        rename_dsp(model)


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0024_tv_protector_specs"),
        ("brands", "0003_replace_brand_list"),
        ("inventory", "0008_product_variety"),
        ("articles", "0003_alter_article_cover"),
        ("banners", "0003_home_section"),
        ("marketing", "0003_help_text_in_toman"),
        ("contact", "0005_drop_channel_kind"),
        ("orders", "0017_order_cancellation"),
        ("returns", "0006_product_variety"),
        ("accounting", "0004_taxsettings_postingfailure"),
    ]

    operations = [migrations.RunPython(rename, migrations.RunPython.noop)]
