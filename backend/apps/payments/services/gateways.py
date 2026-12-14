from dataclasses import dataclass
from typing import Protocol

import httpx
from django.conf import settings

from apps.common.money import toman_to_rial
from apps.payments.models import GatewayKind, Payment, PaymentGateway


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


class Gateway(Protocol):
    def start(self, payment: Payment, callback_url: str) -> StartResult: ...

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult: ...


def _post(url: str, payload: dict) -> dict:
    try:
        response = httpx.post(url, json=payload, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        return response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise GatewayError(str(error)) from error


class ZarinpalGateway:
    """Zarinpal v4 REST API (amounts in Toman, sent with the IRT currency)."""

    def __init__(self, gateway: PaymentGateway) -> None:
        self.gateway = gateway
        host = "sandbox.zarinpal.com" if gateway.sandbox else "payment.zarinpal.com"
        self.api = f"https://{host}/pg/v4/payment"
        self.start_pay = f"https://{host}/pg/StartPay"

    def start(self, payment: Payment, callback_url: str) -> StartResult:
        body = _post(f"{self.api}/request.json", {
            "merchant_id": self.gateway.merchant_id, "amount": payment.amount, "currency": "IRT",
            "description": f"سفارش {payment.order.number}", "callback_url": callback_url,
            "metadata": {"mobile": payment.order.receiver_mobile},
        })
        data = body.get("data") or {}
        if data.get("code") != 100 or not data.get("authority"):
            raise GatewayError(str(body.get("errors")))
        return StartResult(data["authority"], f"{self.start_pay}/{data['authority']}")

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult:
        if params.get("Status") != "OK":
            return VerifyResult(False)
        body = _post(f"{self.api}/verify.json", {
            "merchant_id": self.gateway.merchant_id, "amount": payment.amount, "authority": payment.authority,
        })
        data = body.get("data") or {}
        if data.get("code") in (100, 101):
            return VerifyResult(True, str(data.get("ref_id", "")), data.get("card_pan", ""))
        return VerifyResult(False)


class ZibalGateway:
    """Zibal REST API (the API only accepts Rial, so stored Toman amounts are converted)."""

    API = "https://gateway.zibal.ir/v1"

    def __init__(self, gateway: PaymentGateway) -> None:
        self.gateway = gateway
        self.merchant = "zibal" if gateway.sandbox else gateway.merchant_id

    def start(self, payment: Payment, callback_url: str) -> StartResult:
        body = _post(f"{self.API}/request", {
            "merchant": self.merchant, "amount": toman_to_rial(payment.amount), "callbackUrl": callback_url,
            "orderId": payment.order.number, "mobile": payment.order.receiver_mobile,
        })
        if body.get("result") != 100:
            raise GatewayError(str(body.get("message")))
        track_id = str(body["trackId"])
        return StartResult(track_id, f"https://gateway.zibal.ir/start/{track_id}")

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult:
        if params.get("success") != "1":
            return VerifyResult(False)
        body = _post(f"{self.API}/verify", {"merchant": self.merchant, "trackId": payment.authority})
        if body.get("result") in (100, 201) and self._matches(payment, body):
            return VerifyResult(True, str(body.get("refNumber", "")), body.get("cardNumber", ""))
        return VerifyResult(False)

    @staticmethod
    def _matches(payment: Payment, body: dict) -> bool:
        """The verified transaction is for this order and settled the full amount (a 201 "already verified" may omit them)."""
        amount, order_id = body.get("amount"), body.get("orderId")
        if body.get("result") == 100 and amount is None:
            return False
        if amount is not None and int(amount) != toman_to_rial(payment.amount):
            return False
        return order_id is None or str(order_id) == payment.order.number


class FakeGateway:
    """Development gateway: redirects straight back and always verifies unless Status=NOK."""

    def __init__(self, gateway: PaymentGateway) -> None:
        self.gateway = gateway

    def start(self, payment: Payment, callback_url: str) -> StartResult:
        authority = f"FAKE{payment.pk}"
        return StartResult(authority, f"{callback_url}?Status=OK&Authority={authority}")

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult:
        return VerifyResult(params.get("Status") == "OK", f"FAKE-REF-{payment.pk}", "6037-****-****-1234")


_GATEWAYS = {GatewayKind.ZARINPAL: ZarinpalGateway, GatewayKind.ZIBAL: ZibalGateway, GatewayKind.FAKE: FakeGateway}


def build_gateway(gateway: PaymentGateway) -> Gateway:
    return _GATEWAYS[gateway.kind](gateway)
