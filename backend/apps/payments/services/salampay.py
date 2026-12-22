import secrets
from urllib.parse import quote

import httpx
from django.conf import settings

from apps.common.money import toman_to_rial
from apps.orders.models import Order
from apps.payments.models import Payment, PaymentGateway
from apps.payments.services.types import GatewayError, GatewayRejected, RefundOutcome, StartResult, VerifyResult

PAY_URL = "https://salampay.basalam.com/payment-interface"
REFERENCE_MIN, REFERENCE_MAX = 1_000_000_000, 2_147_483_646  # provider references are signed 32-bit integers
MIN_AMOUNT_RIAL = 1_001
CATEGORY = {"id": 1, "title": "کالا"}
PAID_STATUS = "3"
FAILED_NAMES = frozenset({"FAILED", "CANCELLED", "CANCELED", "EXPIRED", "REJECTED"})
REFUSAL_CODES = frozenset({400, 401, 403, 404, 405, 422})  # with a JSON explanation: nothing was registered


def new_reference() -> int:
    """Random reference for a payment or refund; ids of our own tables may already be taken at the provider."""
    return REFERENCE_MIN + secrets.randbelow(REFERENCE_MAX - REFERENCE_MIN + 1)


class SalampayGateway:
    """SalamPay (Basalam) hosted checkout. Amounts go over the wire in Rial; the client secret is the gateway's merchant id.

    `Payment.authority` keeps our payment reference and `Payment.ref_id` the SalamPay payment id.
    """

    def __init__(self, gateway: PaymentGateway) -> None:
        self.secret = gateway.merchant_id.strip()
        self.api = settings.SALAMPAY_API_URL.rstrip("/")

    def start(self, payment: Payment, callback_url: str) -> StartResult:
        amount, reference = toman_to_rial(payment.amount), new_reference()
        if amount < MIN_AMOUNT_RIAL:
            raise GatewayError(f"SalamPay needs at least {MIN_AMOUNT_RIAL} Rial")
        items, discount = self._items(payment.order, amount)
        response = self._send("POST", "sessions", {
            "amount": amount, "reference_id": reference, "callback_url": callback_url, "items": items, "discount": discount,
            "mobile": payment.order.receiver_mobile, "metadata": {"order_number": payment.order.number},
        })
        session = self._body(response).get("session")
        if not isinstance(session, dict) or not session.get("key"):
            raise GatewayError("SalamPay returned no session")
        if not self._equals(session.get("amount"), amount) or not self._equals(session.get("reference_id"), reference):
            raise GatewayError("SalamPay session does not match the request")
        return StartResult(str(reference), f"{PAY_URL}/{quote(str(session['key']), safe='')}")

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult:
        """Ask SalamPay for the payment; whatever the callback claims is ignored."""
        response = self._send("GET", f"payments/references/{payment.authority}")
        if response.status_code == 404 and self._explains(response):
            return VerifyResult(False, pending=True)  # nothing paid yet, but the hosted page may still be open
        body = self._body(response)
        if not self._equals(body.get("reference_id"), int(payment.authority)) or not self._equals(body.get("amount"), toman_to_rial(payment.amount)):
            raise GatewayError("SalamPay payment does not match the order")
        failed = self._status_name(body.get("status")) in FAILED_NAMES
        if self._status_value(body.get("status")) == PAID_STATUS:
            if failed or not body.get("id"):
                raise GatewayError("SalamPay returned a contradictory payment status")
            return VerifyResult(True, str(body["id"]))
        return VerifyResult(False, pending=not failed)

    def refund(self, payment: Payment, provider_id: str, amount_toman: int) -> str:
        """Ask SalamPay to return `amount_toman`; success only means the request was registered.

        An explained refusal raises GatewayRejected; any other failure leaves the outcome unknown (ask `refund_status`, never resend).
        """
        response = self._send("POST", "refunds", {
            "pay_reference_id": int(payment.authority), "reference_id": int(provider_id),
            "amount": toman_to_rial(amount_toman), "description": f"بازگشت وجه سفارش {payment.order.number}",
        })
        if response.status_code in REFUSAL_CODES and self._explains(response):
            raise GatewayRejected(self._failure(response))
        self._body(response)
        return provider_id

    def refund_status(self, payment: Payment, provider_id: str) -> RefundOutcome:
        """Final state of a refund we registered earlier."""
        response = self._send("GET", f"refunds/{provider_id}/status")
        if response.status_code == 404 and self._explains(response):
            return RefundOutcome.NOT_FOUND
        body = self._body(response)
        adjustment = body.get("adjustment") or {}
        paid_reference = (adjustment.get("pay") or {}).get("reference_id")
        if not self._equals(adjustment.get("reference_id"), int(provider_id)) or not self._equals(paid_reference, int(payment.authority)):
            raise GatewayError("SalamPay refund does not match the request")
        if self._status_value(body.get("final_status")) == PAID_STATUS:
            return RefundOutcome.SUCCESS
        return RefundOutcome.FAILED if self._status_name(body.get("final_status")) in FAILED_NAMES else RefundOutcome.PENDING

    @staticmethod
    def _items(order: Order, amount: int) -> tuple[list[dict], int]:
        """Basket lines and discount in Rial that add up to `amount`; shipping, insurance and fees become one extra line."""
        items = [
            {"id": item.product_id or item.pk, "title": item.title, "unit_price": toman_to_rial(item.unit_price), "quantity": item.quantity, "category": CATEGORY}
            for item in order.items.all()
        ]
        discount = toman_to_rial(order.discount_amount)
        extra = amount + discount - sum(line["unit_price"] * line["quantity"] for line in items)
        if extra > 0:
            items.append({"id": 0, "title": "هزینه ارسال و سایر هزینه‌های سفارش", "unit_price": extra, "quantity": 1, "category": CATEGORY})
        return items, discount - min(extra, 0)

    def _send(self, method: str, path: str, payload: dict | None = None) -> httpx.Response:
        if not self.secret:
            raise GatewayError("SalamPay client secret is not set")
        headers = {"Accept": "application/json", "X-Client-Secret": self.secret}
        try:
            return httpx.request(method, f"{self.api}/public-api/v1/{path}", json=payload, headers=headers, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        except httpx.HTTPError as error:
            raise GatewayError(str(error)) from error

    def _body(self, response: httpx.Response) -> dict:
        body = self._json(response)
        if not 200 <= response.status_code < 300:
            raise GatewayError(self._failure(response))
        if not body:
            raise GatewayError("SalamPay returned an unreadable response")
        return body

    @staticmethod
    def _json(response: httpx.Response) -> dict:
        try:
            body = response.json()
        except ValueError:
            return {}
        return body if isinstance(body, dict) else {}

    def _explains(self, response: httpx.Response) -> bool:
        """The error comes from SalamPay itself; a proxy's error page says nothing about the payment."""
        body = self._json(response)
        return bool(body.get("errors") or body.get("detail"))

    @staticmethod
    def _failure(response: httpx.Response) -> str:
        return f"HTTP {response.status_code}: {response.text[:200]}"

    @staticmethod
    def _equals(value: object, expected: int) -> bool:
        return isinstance(value, int | str) and str(value) == str(expected)

    @staticmethod
    def _status_value(status: object) -> str:
        return str(status.get("value") or status.get("id") or "") if isinstance(status, dict) else str(status or "")

    @staticmethod
    def _status_name(status: object) -> str:
        return str(status.get("name") or "").upper() if isinstance(status, dict) else str(status or "").upper()
