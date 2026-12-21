from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class ErrorSource(models.TextChoices):
    POSTEX = "postex", "پستکس"
    PAYMENT = "payment", "درگاه پرداخت"


class ErrorOperation(models.TextChoices):
    QUOTE = "quote", "استعلام هزینه ارسال"
    REGISTER = "register", "ثبت مرسوله"
    STATUS = "status", "دریافت وضعیت مرسوله"
    LABEL = "label", "دریافت برچسب پستی"
    PAYMENT_START = "payment_start", "شروع پرداخت"
    PAYMENT_VERIFY = "payment_verify", "تأیید پرداخت"
    PAYMENT_DELIVER = "payment_deliver", "اعلام تحویل کالا به درگاه"
    PAYMENT_REFUND = "payment_refund", "بازگشت وجه از درگاه"


class ErrorReason(models.TextChoices):
    TIMEOUT = "timeout", "پاسخ نداد (زمان انتظار تمام شد)"
    CONNECTION = "connection", "اتصال برقرار نشد"
    HTTP_ERROR = "http_error", "خطای سرور"
    REJECTED = "rejected", "درخواست رد شد"
    BAD_RESPONSE = "bad_response", "پاسخ نامعتبر"


class ErrorEvent(TimeStampedModel):
    """One failed call to an external service, with who was affected and what the service answered."""

    source = models.CharField(max_length=20, choices=ErrorSource.choices, db_index=True)
    operation = models.CharField(max_length=20, choices=ErrorOperation.choices, db_index=True)
    reason = models.CharField(max_length=20, choices=ErrorReason.choices, db_index=True)
    method_title = models.CharField(max_length=100, blank=True, help_text="Shipping method involved, if any.")
    http_status = models.PositiveSmallIntegerField(null=True, blank=True)
    detail = models.TextField(blank=True, help_text="What the service answered or the exception text (truncated).")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    user_mobile = models.CharField(max_length=11, blank=True)
    order_number = models.CharField(max_length=20, blank=True, db_index=True)
    context = models.JSONField(default=dict, blank=True)
    fallback_used = models.BooleanField(default=False, help_text="A configured fallback price kept the customer going.")
    is_resolved = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ("-created_at", "-id")
