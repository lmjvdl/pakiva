import time

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.marketplace.models import Marketplace
from apps.marketplace.services import torob_auth

HOST = "testserver"


@pytest.fixture(autouse=True)
def _clear() -> None:
    cache.clear()


@pytest.fixture
def mp(db) -> Marketplace:
    return Marketplace.objects.create(name="ترب", slug="torob", kind="torob", price_unit="toman")


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def feed(client: APIClient, mp: Marketplace, **params):
    return client.get(f"/api/marketplace/feed/{mp.slug}/", {"token": mp.token, **params})


@pytest.fixture
def signer(monkeypatch):
    key = Ed25519PrivateKey.generate()
    public = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
    monkeypatch.setattr(torob_auth, "TOROB_PUBLIC_KEY", public)

    def make(aud: str = HOST, exp_in: int = 300) -> str:
        now = int(time.time())
        return jwt.encode({"aud": aud, "exp": now + exp_in, "nbf": now - 10}, key, algorithm="EdDSA", headers={"v": 1})

    return make
