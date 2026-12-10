from django.db import migrations

NOTE = "موجودی اولیه هنگام راه‌اندازی انبار"


def create_opening_movements(apps, schema_editor) -> None:
    """Book every unit's current stock as an opening movement so ledger sum == stock from day one."""
    Product = apps.get_model("catalog", "Product")
    ProductVariant = apps.get_model("catalog", "ProductVariant")
    StockMovement = apps.get_model("inventory", "StockMovement")
    rows = []
    for variant in ProductVariant.objects.filter(stock__gt=0).select_related("product", "color"):
        rows.append(StockMovement(
            product=variant.product, variant=variant, product_title=variant.product.title, sku=variant.product.sku,
            color_name=variant.color.name, kind="initial", delta=variant.stock, balance_after=variant.stock, note=NOTE,
        ))
    for product in Product.objects.filter(stock__gt=0, variants__isnull=True):
        rows.append(StockMovement(
            product=product, product_title=product.title, sku=product.sku, kind="initial",
            delta=product.stock, balance_after=product.stock, note=NOTE,
        ))
    StockMovement.objects.bulk_create(rows, batch_size=500)


class Migration(migrations.Migration):
    dependencies = [("inventory", "0001_initial")]
    operations = [migrations.RunPython(create_opening_movements, migrations.RunPython.noop)]
