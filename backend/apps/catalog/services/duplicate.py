from django.db import transaction

from apps.catalog.models import Product, ProductAttributeValue, ProductImage, ProductVariant

COPY_TITLE_SUFFIX = " (کپی)"
# Values that belong to one product only: a copy starts hidden, unsold and out of stock.
RESET_FIELDS = {"stock": 0, "sold_count": 0, "is_active": False, "is_featured": False}


def _free_value(field: str, base: str, suffix: str) -> str:
    """`base` + `suffix` cut to the column length and numbered until no other product uses it."""
    limit = Product._meta.get_field(field).max_length
    number = 1
    while True:
        ending = suffix if number == 1 else f"{suffix}-{number}"
        value = f"{base[: limit - len(ending)]}{ending}"
        if not Product.all_objects.filter(**{field: value}).exists():
            return value
        number += 1


def _clone(instance, **changes):
    """Unsaved copy of a row with some columns changed."""
    values = {field.attname: getattr(instance, field.attname) for field in instance._meta.concrete_fields if not field.primary_key}
    return type(instance)(**{**values, **changes})


@transaction.atomic
def duplicate_product(source: Product) -> Product:
    """Create a hidden copy of a product with its texts, prices, specs, varieties and gallery.

    Stock is not copied: units exist once and only enter through the inventory ledger. Gallery rows of the copy
    point at the same stored files, which are never removed from storage when a row is deleted.
    """
    title_limit = Product._meta.get_field("title").max_length
    copy = _clone(
        source, **RESET_FIELDS,
        title=f"{source.title[: title_limit - len(COPY_TITLE_SUFFIX)]}{COPY_TITLE_SUFFIX}",
        slug=_free_value("slug", source.slug, "-copy"), sku=_free_value("sku", source.sku, "-COPY"),
    )
    copy.save()
    ProductImage.objects.bulk_create(_clone(image, product_id=copy.pk, image=image.image.name) for image in source.images.all())
    ProductAttributeValue.objects.bulk_create(_clone(value, product_id=copy.pk) for value in source.attribute_values.all())
    ProductVariant.objects.bulk_create(_clone(variant, product_id=copy.pk, stock=0) for variant in source.variants.all())
    return copy
