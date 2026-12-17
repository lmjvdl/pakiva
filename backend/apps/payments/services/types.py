from dataclasses import dataclass
from typing import Protocol

from apps.payments.models import Payment


class GatewayError(Exception):
    """Gateway request failed."""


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


class Gateway(Protocol):
    def start(self, payment: Payment, callback_url: str) -> StartResult: ...

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult: ...
