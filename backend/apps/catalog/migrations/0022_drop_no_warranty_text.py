from django.db import migrations

from apps.catalog.services.warranty import clean_warranty_info, drop_no_warranty


def drop_text(apps, schema_editor) -> None:
    """Products without a warranty must not say so anywhere: it only puts customers off."""
    products = apps.get_model("catalog", "Product").objects
    for pk, info, description, short in products.values_list("pk", "warranty_info", "description", "short_description").iterator():
        new = {"warranty_info": clean_warranty_info(info), "description": drop_no_warranty(description), "short_description": drop_no_warranty(short)}
        if new != {"warranty_info": info, "description": description, "short_description": short}:
            products.filter(pk=pk).update(**new)


class Migration(migrations.Migration):

    dependencies = [("catalog", "0021_optional_brand")]

    operations = [migrations.RunPython(drop_text, migrations.RunPython.noop)]
