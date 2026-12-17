import base64

import httpx
from django.conf import settings
from django.core.cache import cache

from apps.common.money import toman_to_rial
from apps.orders.models import Order
from apps.payments.models import Payment, PaymentGateway
from apps.payments.services.types import GatewayError, StartResult, VerifyResult

API_VERSION = "2022-02-02"
TICKET_TYPE = 11  # every feature of the unified payment gateway (UPG)
DURABLE_GOOD = 1  # product type of the basket items (home appliances)
CREDIT_PURCHASE_TYPES = frozenset({5, 13})  # CREDIT and BNPL purchases must be reported as delivered
TOKEN_CACHE_KEY = "digipay:access-token"
TOKEN_SAFETY_SECONDS = 60
UNKNOWN_RESULT_CODES = frozenset({9004, 9011})  # purchase still in progress / verification outcome unknown


class DigipayGateway:
    """DigiPay unified payment gateway (credit, BNPL and wallet). All amounts go over the wire in Rial."""

    def __init__(self, gateway: PaymentGateway) -> None:
        self.gateway = gateway
        self.api = settings.DIGIPAY_API_URL.rstrip("/")

    def start(self, payment: Payment, callback_url: str) -> StartResult:
        order = payment.order
        body = self._call("POST", f"tickets/business?type={TICKET_TYPE}", {
            "amount": toman_to_rial(payment.amount), "cellNumber": order.receiver_mobile,
            "providerId": self._provider_id(payment), "callbackUrl": callback_url,
            "basketDetailsDto": {"basketId": order.number, "items": self._basket_items(order)},
        })
        if not body.get("redirectUrl") or not body.get("ticket"):
            raise GatewayError(self._failure(body))
        return StartResult(str(body["ticket"]), body["redirectUrl"])

    def verify(self, payment: Payment, params: dict[str, str]) -> VerifyResult:
        tracking_code, purchase_type = params.get("trackingCode", ""), params.get("type", "")
        if params.get("result") == "FAILURE" or not tracking_code or not purchase_type.isdigit():
            return VerifyResult(False)
        if not self._callback_matches(payment, params):
            return VerifyResult(False)
        body = self._call("POST", f"purchases/verify?type={purchase_type}", {
            "trackingCode": tracking_code, "providerId": self._provider_id(payment),
        }, expected_failure=True)
        status = self._status(body)
        if status in UNKNOWN_RESULT_CODES:
            raise GatewayError(self._failure(body))
        if status != 0 or not self._response_matches(payment, body):
            return VerifyResult(False)
        return VerifyResult(True, tracking_code, str(body.get("maskedPan") or ""), int(purchase_type))

    def deliver(self, payment: Payment, order: Order, delivered_at_ms: int, product_titles: list[str]) -> None:
        """Tell DigiPay the goods reached the customer (required for credit and BNPL purchases)."""
        body = self._call("POST", f"purchases/deliver?type={payment.purchase_type}", {
            "deliveryDate": delivered_at_ms, "invoiceNumber": order.number,
            "trackingCode": payment.ref_id, "products": product_titles,
        })
        if self._status(body) != 0:
            raise GatewayError(self._failure(body))

    @staticmethod
    def _provider_id(payment: Payment) -> str:
        return str(payment.pk)

    @staticmethod
    def _basket_items(order: Order) -> list[dict]:
        return [
            {"productCode": item.sku, "brand": item.brand_name, "productType": DURABLE_GOOD, "count": item.quantity}
            for item in order.items.all()
        ]

    def _callback_matches(self, payment: Payment, params: dict[str, str]) -> bool:
        """The callback is only a claim: it must describe this payment before we ask DigiPay to verify it."""
        return params.get("providerId") == self._provider_id(payment) and params.get("amount") == str(toman_to_rial(payment.amount))

    def _response_matches(self, payment: Payment, body: dict) -> bool:
        return str(body.get("providerId")) == self._provider_id(payment) and body.get("amount") == toman_to_rial(payment.amount)

    @staticmethod
    def _status(body: dict) -> int | None:
        return (body.get("result") or {}).get("status")

    @staticmethod
    def _failure(body: dict) -> str:
        result = body.get("result") or {}
        return f"{result.get('status')}: {result.get('message')}"

    def _call(self, method: str, path: str, payload: dict, *, expected_failure: bool = False) -> dict:
        """Authenticated JSON call. A 401 refreshes the token once; business errors (422) are returned when expected."""
        for attempt in range(2):
            response = self._send(method, path, payload)
            if response.status_code == 401 and attempt == 0:
                cache.delete(TOKEN_CACHE_KEY)
                continue
            break
        if response.status_code == 200 or (expected_failure and response.status_code == 422):
            return self._json(response)
        raise GatewayError(f"HTTP {response.status_code}: {response.text[:200]}")

    def _send(self, method: str, path: str, payload: dict) -> httpx.Response:
        headers = {
            "Authorization": f"Bearer {self._token()}", "Agent": "WEB", "Digipay-Version": API_VERSION,
            "Content-Type": "application/json; charset=UTF-8",
        }
        try:
            return httpx.request(method, f"{self.api}/{path}", json=payload, headers=headers, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        except httpx.HTTPError as error:
            raise GatewayError(str(error)) from error

    def _token(self) -> str:
        """OAuth access token, cached until shortly before it expires."""
        cached = cache.get(TOKEN_CACHE_KEY)
        if cached:
            return cached
        credentials = f"{settings.DIGIPAY_CLIENT_ID}:{settings.DIGIPAY_CLIENT_SECRET}".encode()
        try:
            response = httpx.post(
                f"{self.api}/oauth/token",
                headers={"Authorization": f"Basic {base64.b64encode(credentials).decode()}"},
                data={"username": settings.DIGIPAY_USERNAME, "password": settings.DIGIPAY_PASSWORD, "grant_type": "password"},
                timeout=settings.EXTERNAL_HTTP_TIMEOUT,
            )
        except httpx.HTTPError as error:
            raise GatewayError(str(error)) from error
        body = self._json(response)
        if response.status_code != 200 or not body.get("access_token"):
            raise GatewayError(f"DigiPay login failed (HTTP {response.status_code})")
        cache.set(TOKEN_CACHE_KEY, body["access_token"], max(int(body.get("expires_in", 0)) - TOKEN_SAFETY_SECONDS, 1))
        return body["access_token"]

    @staticmethod
    def _json(response: httpx.Response) -> dict:
        try:
            return response.json()
        except ValueError as error:
            raise GatewayError("DigiPay returned a non-JSON response") from error
