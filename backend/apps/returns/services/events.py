from apps.returns.models import ReturnEvent, ReturnRequest
from apps.sms.services.send import send_template


def record_status(request: ReturnRequest) -> None:
    """Append the request's current status to its history."""
    ReturnEvent.objects.create(request=request, status=request.status)


def notify_customer(template_key: str, request: ReturnRequest, **context: object) -> None:
    """Queue a templated SMS to the requester (skipped when the template is missing or off)."""
    mobile = request.user.mobile or request.order.receiver_mobile
    send_template(template_key, mobile, return_number=request.number, order_number=request.order.number, **context)
