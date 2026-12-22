from dataclasses import dataclass
from enum import StrEnum
from typing import Protocol

from apps.payments.models import Payment


class GatewayError(Exception):
    """Gateway request failed; the outcome may be unknown."""


class GatewayRejected(GatewayError):
    """The gateway understood the request and definitely refused it."""


class RefundOutcome(StrEnum):
    SUCCESS = "success"
    FAILED = "failed"
    PENDING = "pending"
    NOT_FOUND = "not_found"


@dataclass(frozen=True)
class StartResult:
    authority: str
    redirect_url: str


@dataclass(frozen=True)
class VerifyResult:
    ok: bool
    ref_id: str = ""
    card_pan: str = ""
    purchase_type: int | None = None
    pending: bool = False  # not settled yet: neither paid nor failed


class Gateway(Protocol):
    def start(self, payment: Payment, callback_url: str) -> StartResult: ...

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult: ...
