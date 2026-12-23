"""Iranian IBAN (Sheba): normalisation, checksum validation and the serializer fields that collect a refund account."""
import re
from typing import Any

from rest_framework import serializers

from apps.common import messages

_IBAN_PATTERN = re.compile(r"^IR[0-9]{24}$")
_ASCII_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def normalize_iban(value: str) -> str:
    """Upper-case an IBAN, drop spaces and dashes, accept Persian digits and add the IR prefix when only digits were typed."""
    iban = re.sub(r"[\s-]", "", value).translate(_ASCII_DIGITS).upper()
    return f"IR{iban}" if re.fullmatch(r"[0-9]{24}", iban) else iban


def is_valid_iban(value: str) -> bool:
    """Iranian IBAN: IR + 24 digits whose ISO 7064 mod-97 check equals 1."""
    iban = normalize_iban(value)
    if not _IBAN_PATTERN.match(iban):
        return False
    rearranged = iban[4:] + iban[:4]
    numeric = "".join(str(int(char, 36)) for char in rearranged)
    return int(numeric) % 97 == 1


class IbanField(serializers.CharField):
    """Iranian IBAN, normalized and checksum-validated."""

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(max_length=40, **kwargs)

    def to_internal_value(self, data: Any) -> str:
        iban = normalize_iban(super().to_internal_value(data))
        if iban and not is_valid_iban(iban):
            raise serializers.ValidationError(messages.IBAN_INVALID)
        return iban


class RefundAccountSerializer(serializers.Serializer):
    """Where money goes back to: a Sheba held by the person who placed the order, which the customer has to confirm."""

    refund_iban = IbanField(error_messages={"required": messages.IBAN_REQUIRED, "blank": messages.IBAN_REQUIRED})
    refund_holder = serializers.CharField(max_length=100, min_length=3, error_messages={
        "required": messages.IBAN_HOLDER_REQUIRED, "blank": messages.IBAN_HOLDER_REQUIRED, "min_length": messages.IBAN_HOLDER_REQUIRED,
    })
    owner_confirmed = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if "refund_iban" in attrs and not attrs.pop("owner_confirmed", False):
            raise serializers.ValidationError({"owner_confirmed": messages.IBAN_OWNER_CONFIRM})
        return attrs
