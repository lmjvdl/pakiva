from celery import shared_task

from apps.payments.services.types import GatewayError

DELIVERY_RETRY_DELAYS = (60, 300, 1800, 7200)


@shared_task(name="celery_tasks.payments.report_delivery", bind=True, max_retries=len(DELIVERY_RETRY_DELAYS))
def report_delivery(self, order_id: int) -> None:
    """Report a delivered order to the payment gateway, retrying with backoff."""
    from apps.payments.services.delivery import report_delivery as report

    try:
        report(order_id)
    except GatewayError as error:
        if self.request.retries >= self.max_retries:
            raise
        raise self.retry(exc=error, countdown=DELIVERY_RETRY_DELAYS[self.request.retries])
