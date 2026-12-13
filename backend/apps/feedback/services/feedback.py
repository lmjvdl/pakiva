import secrets
from typing import Any

from django.utils import timezone

from apps.accounts.models import User
from apps.common.realtime import publish_event
from apps.feedback.models import Feedback, FeedbackStatus
from apps.sms.services.send import send_template


def _code() -> str:
    while True:
        code = f"FB{secrets.randbelow(10**8):08d}"
        if not Feedback.objects.filter(code=code).exists():
            return code


def submit_feedback(user: User | None, data: dict[str, Any]) -> Feedback:
    """Store a submission; a signed-in sender is linked and their mobile fills the contact when none was typed."""
    fields = {key: value for key, value in data.items() if key != "website"}
    if user is not None:
        fields.setdefault("mobile", "")
        fields["mobile"] = fields["mobile"] or (user.mobile or "")
    feedback = Feedback.objects.create(code=_code(), user=user, **fields)
    publish_event("new_feedback", f"پیام جدید: {feedback.get_kind_display()}")
    return feedback


def update_feedback(feedback: Feedback, data: dict[str, Any]) -> Feedback:
    """Staff update. A new public response stamps the time and texts the sender (when they have a mobile)."""
    new_response = "response" in data and data["response"] != feedback.response
    for field in ("status", "admin_note", "response"):
        if field in data:
            setattr(feedback, field, data[field])
    if new_response and feedback.response:
        feedback.responded_at = timezone.now()
        if "status" not in data and feedback.status in (FeedbackStatus.NEW, FeedbackStatus.REVIEWING):
            feedback.status = FeedbackStatus.RESOLVED
        if feedback.user and feedback.user.mobile:
            send_template("feedback_reply", feedback.user.mobile, tracking_code=feedback.code, code=feedback.code)
    elif feedback.status == FeedbackStatus.NEW and "status" not in data and "admin_note" in data:
        feedback.status = FeedbackStatus.REVIEWING
    feedback.save()
    return feedback
