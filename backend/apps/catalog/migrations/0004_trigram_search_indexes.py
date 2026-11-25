"""PostgreSQL-only: trigram GIN indexes so `icontains` product search can use an index.

No-op on other databases (SQLite in local dev/tests).
"""
from django.db import migrations

INDEXES = {
    "product_title_trgm_idx": "catalog_product (title gin_trgm_ops)",
    "product_sku_trgm_idx": "catalog_product (sku gin_trgm_ops)",
    "product_short_desc_trgm_idx": "catalog_product (short_description gin_trgm_ops)",
}


def create(apps, schema_editor) -> None:
    if schema_editor.connection.vendor != "postgresql":
        return
    schema_editor.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    for name, target in INDEXES.items():
        schema_editor.execute(f"CREATE INDEX IF NOT EXISTS {name} ON {target.replace(' (', ' USING gin (', 1)}")


def drop(apps, schema_editor) -> None:
    if schema_editor.connection.vendor != "postgresql":
        return
    for name in INDEXES:
        schema_editor.execute(f"DROP INDEX IF EXISTS {name}")


class Migration(migrations.Migration):
    dependencies = [("catalog", "0003_product_product_active_category_idx_and_more")]
    operations = [migrations.RunPython(create, drop)]
