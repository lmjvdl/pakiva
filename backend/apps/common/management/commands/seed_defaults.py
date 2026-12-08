from django.conf import settings
from django.core.management.base import BaseCommand

from apps.payments.models import GatewayKind, PaymentGateway
from apps.shipping.models import ShippingProvider, ShippingProviderKind
from apps.tickets.models import Department
from apps.sms.models import SmsProvider, SmsProviderKind, SmsTemplate

TEMPLATES = {
    "order_paid": ("پرداخت موفق", "سفارش {order_number} با مبلغ {total} ریال ثبت شد. از خرید شما سپاسگزاریم."),
    "ticket_reply": ("پاسخ تیکت", "پشتیبانان به تیکت {ticket_number} شما پاسخ دادند. برای مشاهده وارد حساب خود شوید."),
    "feedback_reply": ("پاسخ به انتقاد و پیشنهاد", "پیام شما با کد {code} بررسی و پاسخ داده شد. برای مشاهده‌ی پاسخ وارد حساب خود شوید."),
    "order_shipped": ("ارسال سفارش", "سفارش {order_number} ارسال شد. کد رهگیری: {tracking_code}"),
}


class Command(BaseCommand):
    """Create starter SMS/shipping/payment configuration (editable from the admin panel)."""

    help = "Seed default SMS templates, a console SMS provider, flat shipping and (in dev) the fake gateway."

    def handle(self, *args, **options) -> None:
        for key, (title, body) in TEMPLATES.items():
            SmsTemplate.objects.get_or_create(key=key, defaults={"title": title, "body": body})
        if not SmsProvider.objects.exists():
            SmsProvider.objects.create(kind=SmsProviderKind.CONSOLE, title="کنسول (آزمایشی)", is_default=True)
        if not ShippingProvider.objects.exists():
            ShippingProvider.objects.create(
                kind=ShippingProviderKind.FIXED, title="پست پیشتاز", is_default=True,
                base_cost=300_000, per_kg_cost=100_000, free_over=50_000_000,
            )
        if settings.PAYMENTS_ALLOW_FAKE and not PaymentGateway.objects.exists():
            PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="درگاه آزمایشی", is_default=True)
        for order, (slug, name, sla) in enumerate([("support", "پشتیبانی عمومی", 24), ("sales", "فروش و سفارش‌ها", 12), ("finance", "مالی و پرداخت", 12)]):
            Department.objects.get_or_create(slug=slug, defaults={"name": name, "response_sla_hours": sla, "sort_order": order})
        self.stdout.write(self.style.SUCCESS("defaults ready"))
