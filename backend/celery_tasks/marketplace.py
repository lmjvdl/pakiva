from celery import shared_task


@shared_task(name="celery_tasks.marketplace.push_product", autoretry_for=(), max_retries=0)
def push_product(marketplace_id: int, product_id: int) -> bool:
    """Push a product change to a marketplace webhook."""
    from apps.marketplace.services.push import push_product_update

    return push_product_update(marketplace_id, product_id)


@shared_task(name="celery_tasks.marketplace.enforce_torob_hold", autoretry_for=(), max_retries=0)
def enforce_torob_hold() -> int:
    """Re-deactivate products Torob imported while the shop keeps them hidden."""
    from apps.marketplace.models import Marketplace, MarketplaceKind
    from apps.marketplace.services.torob_shop_api import TorobApiError, enforce_hold

    total = 0
    for marketplace in Marketplace.objects.filter(kind=MarketplaceKind.TOROB, is_active=True):
        try:
            total += enforce_hold(marketplace)
        except TorobApiError:
            continue
    return total
