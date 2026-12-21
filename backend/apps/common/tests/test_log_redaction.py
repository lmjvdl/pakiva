import logging

from apps.common.log_redaction import REDACTED, RedactSecretsFilter, redact


def test_redacts_jwt_bearer_and_secret_pairs() -> None:
    text = 'Authorization: Bearer abc.def.ghi {"code": "12345", "password":"pw"} refresh=eyJa.eyJb.sig'
    cleaned = redact(text)
    for secret in ("abc.def.ghi", "12345", '"pw"', "eyJa.eyJb.sig"):
        assert secret not in cleaned
    assert REDACTED in cleaned


def test_keeps_ordinary_text() -> None:
    assert redact("order HP-1001 paid by 09120000000") == "order HP-1001 paid by 09120000000"


def test_filter_formats_args_before_redacting() -> None:
    record = logging.LogRecord("x", logging.INFO, __file__, 1, "otp=%s sent", ("98765",), None)
    RedactSecretsFilter().filter(record)
    assert record.getMessage() == f"otp={REDACTED} sent"
