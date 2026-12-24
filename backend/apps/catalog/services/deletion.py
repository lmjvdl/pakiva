from django.db import transaction

from apps.catalog.models import Product, ProductAttributeValue, ProductImage, ProductVariant
from apps.common import messages
from apps.common.exceptions import DomainError

# Rows that are part of the product itself and go away with it.
OWN_PARTS = (ProductImage, ProductAttributeValue, ProductVariant)
OTHER_USAGE = "بخش‌های دیگر"
USAGE_LABELS = {
    "orders.orderitem": "سفارش‌ها",
    "inventory.stockmovement": "گردش موجودی انبار",
    "inventory.instoresale": "فروش حضوری",
    "inventory.stockunit": "سریال‌ها",
    "inventory.stockreceiptline": "رسید خرید",
    "inventory.stocktakeline": "انبارگردانی",
    "cart.cartitem": "سبد خرید مشتریان",
    "articles.article": "مقالات",
    "qa.question": "پرسش‌ها",
    "alerts.productalert": "اطلاع‌رسانی به مشتریان",
    "buyerphotos.photosubmission": "عکس خریداران",
    "reviews.review": "نظرات",
}


def product_usages(product: Product) -> list[str]:
    """Persian names of the sections that refer to the product.

    Walks every relation of the model, hidden ones included, so a new app that points at products is covered by itself.
    """
    labels: list[str] = []
    for relation in Product._meta.get_fields(include_hidden=True):
        if not relation.is_relation or not relation.auto_created or relation.concrete or relation.related_model in OWN_PARTS:
            continue
        model = relation.related_model
        if model._meta.auto_created:
            continue  # the join table of a many-to-many relation that is checked by itself
        if model._base_manager.filter(**{relation.field.name: product}).exists():
            labels.append(USAGE_LABELS.get(model._meta.label_lower, OTHER_USAGE))
    return list(dict.fromkeys(labels))


@transaction.atomic
def delete_unused_product(product: Product) -> None:
    """Delete a product nothing refers to; the row lock keeps new references out while checking."""
    locked = Product.objects.select_for_update().get(pk=product.pk)
    usages = product_usages(locked)
    if usages:
        raise DomainError(messages.PRODUCT_IN_USE.format(places="، ".join(usages)))
    locked.delete()
