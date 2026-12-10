import logging
from typing import Protocol

import httpx
from django.conf import settings

from apps.sms.models import SmsProvider, SmsProviderKind

logger = logging.getLogger(__name__)


class SmsSendError(Exception):
    """Provider rejected or failed to send a message."""


class SmsBackend(Protocol):
    def send(self, mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None) -> str:
        """Send a message (a provider pattern when `pattern_code` is set); return the provider's raw response."""


class ConsoleBackend:
    """Logs messages instead of sending them (development)."""

    def __init__(self, provider: SmsProvider | None = None) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None) -> str:
        logger.info("SMS to %s: %s", mobile, text)
        return "logged"


class KavenegarBackend:
    """Kavenegar REST API (https://kavenegar.com/rest.html)."""

    def __init__(self, provider: SmsProvider) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None) -> str:
        url = f"https://api.kavenegar.com/v1/{self.provider.api_key}/sms/send.json"
        params = {"receptor": mobile, "message": text}
        if self.provider.sender:
            params["sender"] = self.provider.sender
        response = httpx.post(url, data=params, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        body = response.text
        if response.status_code != 200:
            raise SmsSendError(body)
        return body


class MelipayamakBackend:
    """Melipayamak REST API (SendSMS)."""

    URL = "https://rest.payamak-panel.com/api/SendSMS/SendSMS"

    def __init__(self, provider: SmsProvider) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None) -> str:
        payload = {
            "username": self.provider.username, "password": self.provider.password,
            "to": mobile, "from": self.provider.sender, "text": text,
        }
        response = httpx.post(self.URL, json=payload, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        body = response.text
        if response.status_code != 200:
            raise SmsSendError(body)
        return body


class IppanelBackend:
    """IPPanel Edge API (https://docs.ippanel.com): pattern messages when a pattern code is set, plain webservice otherwise."""

    URL = "https://edge.ippanel.com/v1/api/send"

    def __init__(self, provider: SmsProvider) -> None:
        self.provider = provider

    @staticmethod
    def _e164(mobile: str) -> str:
        return "+98" + mobile[1:] if mobile.startswith("0") else mobile

    def _payload(self, mobile: str, text: str, pattern_code: str, params: dict[str, str] | None) -> dict[str, object]:
        sender = self.provider.sender if self.provider.sender.startswith("+") else "+" + self.provider.sender
        if pattern_code:
            return {
                "sending_type": "pattern", "from_number": sender, "code": pattern_code,
                "recipients": [self._e164(mobile)], "params": params or {},
            }
        return {
            "sending_type": "webservice", "from_number": sender, "message": text,
            "params": {"recipients": [self._e164(mobile)]},
        }

    def send(self, mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None) -> str:
        headers = {"Authorization": self.provider.api_key, "Content-Type": "application/json"}
        response = httpx.post(self.URL, json=self._payload(mobile, text, pattern_code, params), headers=headers, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        body = response.text
        try:
            accepted = response.status_code == 200 and response.json()["meta"]["status"] is True
        except (ValueError, KeyError, TypeError):
            accepted = False
        if not accepted:
            raise SmsSendError(body)
        return body

    def credit(self) -> str:
        """Remaining credit as reported by the panel."""
        response = httpx.get(
            "https://edge.ippanel.com/v1/api/payment/credit/mine",
            headers={"Authorization": self.provider.api_key}, timeout=settings.EXTERNAL_HTTP_TIMEOUT,
        )
        try:
            return str(response.json()["data"]["credit"])
        except (ValueError, KeyError, TypeError) as error:
            raise SmsSendError(response.text) from error


_BACKENDS = {
    SmsProviderKind.IPPANEL: IppanelBackend,
    SmsProviderKind.CONSOLE: ConsoleBackend,
    SmsProviderKind.KAVENEGAR: KavenegarBackend,
    SmsProviderKind.MELIPAYAMAK: MelipayamakBackend,
}


def build_backend(provider: SmsProvider | None) -> SmsBackend:
    """Instantiate the backend for a provider (console when none is configured)."""
    if provider is None:
        return ConsoleBackend()
    return _BACKENDS[provider.kind](provider)
