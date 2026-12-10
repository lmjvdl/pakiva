import re

_IBAN_PATTERN = re.compile(r"^IR\d{24}$")


def normalize_iban(value: str) -> str:
    """Upper-case an IBAN and drop spaces and dashes."""
    return re.sub(r"[\s-]", "", value).upper()


def is_valid_iban(value: str) -> bool:
    """Iranian IBAN: IR + 24 digits whose ISO 7064 mod-97 check equals 1."""
    iban = normalize_iban(value)
    if not _IBAN_PATTERN.match(iban):
        return False
    rearranged = iban[4:] + iban[:4]
    numeric = "".join(str(int(char, 36)) for char in rearranged)
    return int(numeric) % 97 == 1
