from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.alerts import messages
from apps.alerts.models import AlertKind, ProductAlert
from apps.catalog.models import Product
from apps.catalog.selectors.products import with_pricing
from apps.common.exceptions import DomainError
from apps.sms.services.send import send_template


def current_price(product_id: int) -> int:
    """Final (discounted when active) price in Toman."""
    return with_pricing(Product.objects.filter(pk=product_id)).values_list("final_price", flat=True).get()


def _link(product: Product) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/product/{product.slug}"


@transaction.atomic
def subscribe(user: User, product: Product, kind: str) -> tuple[ProductAlert, str]:
    """Create or re-arm an alert; returns it with the success message."""
    if not user.mobile:
        raise DomainError(messages.ALERT_NEEDS_MOBILE)
    if kind == AlertKind.BACK_IN_STOCK and product.stock > 0:
        raise DomainError(messages.ALERT_PRODUCT_IN_STOCK)
    alert, _ = ProductAlert.objects.update_or_create(
        user=user, product=product, kind=kind,
        defaults={"baseline_price": current_price(product.pk), "notified_at": None},
    )
    return alert, messages.ALERT_CREATED_STOCK if kind == AlertKind.BACK_IN_STOCK else messages.ALERT_CREATED_PRICE


def _fire(alerts, template: str, **context: object) -> int:
    """Send one SMS per pending alert and stamp it so it never fires twice."""
    count = 0
    for alert in alerts.select_related("user"):
        if alert.user.mobile:
            send_template(template, alert.user.mobile, **context)
            count += 1
    alerts.update(notified_at=timezone.now())
    return count


def notify_back_in_stock(product_id: int) -> int:
    """Text everyone waiting for this product, once it is purchasable again."""
    product = Product.objects.filter(pk=product_id, is_active=True, stock__gt=0).first()
    if product is None:
        return 0
    pending = ProductAlert.objects.filter(product=product, kind=AlertKind.BACK_IN_STOCK, notified_at__isnull=True)
    return _fire(pending, "back_in_stock", product=product.title, link=_link(product))


def notify_price_drop(product_id: int) -> int:
    """Text everyone whose baseline is above the current price of an active, in-stock product."""
    product = Product.objects.filter(pk=product_id, is_active=True, stock__gt=0).first()
    if product is None:
        return 0
    price = current_price(product.pk)
    pending = ProductAlert.objects.filter(
        product=product, kind=AlertKind.PRICE_DROP, notified_at__isnull=True, baseline_price__gt=price,
    )
    return _fire(pending, "price_drop", product=product.title, price=f"{price:,}", link=_link(product))
