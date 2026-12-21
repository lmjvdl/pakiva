import logging
import re

REDACTED = "[redacted]"
_PATTERNS = (
    # Bearer/JWT tokens anywhere in a message.
    (re.compile(r"(?i)\bbearer\s+[\w.-]+"), f"Bearer {REDACTED}"),
    (re.compile(r"\beyJ[\w-]+\.[\w-]+\.[\w-]+"), REDACTED),
    # key=value / "key": "value" pairs of secrets.
    (
        re.compile(r"""(?i)(["']?\b(?:password|passwd|code|otp|token|refresh|access|secret|api[_-]?key|authorization|merchant(?:_id)?)\b["']?\s*[:=]\s*)(["']?)[^"',&\s}]+"""),
        rf"\1\2{REDACTED}",
    ),
)


def redact(text: str) -> str:
    for pattern, replacement in _PATTERNS:
        text = pattern.sub(replacement, text)
    return text


class RedactSecretsFilter(logging.Filter):
    """Mask passwords, OTP codes, JWTs and API keys before a record reaches any handler."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.msg = redact(record.getMessage())
        record.args = None
        return True
