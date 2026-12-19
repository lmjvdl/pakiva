import jwt
from jwt import PyJWTError

# Torob's published EdDSA (ed25519) public key used to sign Product API v3 requests.
TOROB_PUBLIC_KEY = """-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=
-----END PUBLIC KEY-----"""
SUPPORTED_TOKEN_VERSION = "1"


def is_valid_torob_token(token: str, version: str, host: str) -> bool:
    """True when `token` is a Torob-signed JWT, unexpired, and issued for this exact host (aud)."""
    if not token or version != SUPPORTED_TOKEN_VERSION or not host:
        return False
    try:
        jwt.decode(token, key=TOROB_PUBLIC_KEY, algorithms=["EdDSA"], audience=host, options={"require": ["exp", "aud"]})
    except PyJWTError:
        return False
    return True
