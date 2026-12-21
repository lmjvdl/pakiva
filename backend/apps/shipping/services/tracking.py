from apps.orders.models import Order

IRAN_POST_TRACKING = "https://tracking.post.ir/?id={code}"


def carrier_tracking_url(code: str) -> str | None:
    """The carrier's own tracking page for a shipped order's tracking code, or None for an unknown code."""
    order = Order.objects.filter(tracking_code=code).select_related("shipping_provider_ref", "shipment").first()
    if order is None:
        return None
    shipment = getattr(order, "shipment", None)
    if shipment and shipment.tracking_url:
        return shipment.tracking_url
    provider = order.shipping_provider_ref
    template = (provider.tracking_url_template if provider else "") or IRAN_POST_TRACKING
    return template.replace("{code}", code)
