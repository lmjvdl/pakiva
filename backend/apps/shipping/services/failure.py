from dataclasses import dataclass

import httpx

from apps.common.exceptions import DomainError
from apps.errorlog.models import ErrorReason
from apps.shipping.messages import SHIPPING_UNAVAILABLE

SERVER_ERROR_FROM = 500


@dataclass(frozen=True)
class Failure:
    """Why a carrier call failed, in terms the error log understands."""

    reason: str
    detail: str
    http_status: int | None = None


@dataclass(frozen=True)
class PricedQuote:
    """A price, plus the failure that made us fall back to a configured price (if any)."""

    amount: int
    failure: Failure | None = None


class ShippingProviderError(DomainError):
    """A provider could not price the parcel and there is no fallback price."""

    def __init__(self, failure: Failure) -> None:
        super().__init__(SHIPPING_UNAVAILABLE, 503)
        self.failure = failure


def classify(error: Exception) -> Failure:
    """Map a transport or parsing exception to a Failure."""
    if isinstance(error, httpx.TimeoutException):
        return Failure(ErrorReason.TIMEOUT, str(error) or type(error).__name__)
    if isinstance(error, httpx.HTTPStatusError):
        status = error.response.status_code
        reason = ErrorReason.HTTP_ERROR if status >= SERVER_ERROR_FROM else ErrorReason.REJECTED
        return Failure(reason, error.response.text, status)
    if isinstance(error, httpx.RequestError):
        return Failure(ErrorReason.CONNECTION, str(error) or type(error).__name__)
    return Failure(ErrorReason.BAD_RESPONSE, f"{type(error).__name__}: {error}")
