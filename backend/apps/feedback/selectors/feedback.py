from django.db.models import Count, QuerySet

from apps.feedback.models import Feedback, FeedbackStatus


def user_feedback(user) -> QuerySet[Feedback]:
    return Feedback.objects.filter(user=user)


def admin_feedback() -> QuerySet[Feedback]:
    return Feedback.objects.select_related("user")


def feedback_stats() -> dict[str, int]:
    counts = {value: 0 for value in FeedbackStatus.values}
    for row in Feedback.objects.values("status").annotate(total=Count("id")):
        counts[row["status"]] = row["total"]
    return counts
