from celery import shared_task


@shared_task(name="celery_tasks.marketplace.push_product", autoretry_for=(), max_retries=0)
def push_product(marketplace_id: int, product_id: int) -> bool:
    """Push a product change to a marketplace webhook."""
    from apps.marketplace.services.push import push_product_update

    return push_product_update(marketplace_id, product_id)
