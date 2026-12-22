from rest_framework.permissions import SAFE_METHODS
from rest_framework.permissions import SAFE_METHODS
from rest_framework.request import Request
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


def is_page_render(request: Request) -> bool:
    """Whether the storefront server itself is reading data to render a page.

    Those reads come straight over the internal network. nginx sets X-Real-IP on everything from outside, so a
    visitor who sends the marker header still counts as a visitor.
    """
    return request.method in SAFE_METHODS and "HTTP_X_PAGE_RENDER" in request.META and "HTTP_X_REAL_IP" not in request.META


class PageRenderExemptMixin:
    """All page renders share the storefront server's address, so one visitor's limit must not apply to them."""

    def allow_request(self, request: Request, view) -> bool:
        return is_page_render(request) or super().allow_request(request, view)


class VisitorAnonThrottle(PageRenderExemptMixin, AnonRateThrottle):
    pass


class VisitorUserThrottle(PageRenderExemptMixin, UserRateThrottle):
    pass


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
