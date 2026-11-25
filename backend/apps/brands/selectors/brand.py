from django.db.models import QuerySet

from apps.brands.models import Brand


def active_brands() -> QuerySet[Brand]:
    """Brands visible in the storefront."""
    return Brand.objects.filter(is_active=True)
