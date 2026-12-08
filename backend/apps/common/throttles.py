from rest_framework.permissions import SAFE_METHODS
from rest_framework.throttling import UserRateThrottle


class CommunityWriteThrottle(UserRateThrottle):
    """Caps how fast one user (or IP, when anonymous) can submit reviews, questions, answers and comments."""

    scope = "community"


class FeedbackThrottle(UserRateThrottle):
    """Caps feedback submissions, which are open to guests."""

    scope = "feedback"


class SurveyThrottle(UserRateThrottle):
    scope = "survey"


class WriteThrottleMixin:
    """Apply `write_throttle` to every unsafe request of a view."""

    write_throttle: type[UserRateThrottle] = CommunityWriteThrottle

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.request.method not in SAFE_METHODS:
            throttles.append(self.write_throttle())
        return throttles
