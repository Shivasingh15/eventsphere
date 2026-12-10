from datetime import timedelta

import pytest

from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_creates_non_plaintext_bcrypt_hash() -> None:
    raw = "StrongPass@123"
    hashed = hash_password(raw)

    assert hashed != raw
    assert hashed.startswith("$2")
    assert verify_password(raw, hashed) is True


def test_verify_password_rejects_wrong_password() -> None:
    hashed = hash_password("CorrectHorse@99")

    assert verify_password("WrongHorse@99", hashed) is False


def test_create_and_decode_access_token_roundtrip() -> None:
    token = create_access_token(subject="user-uuid-123", role="customer")
    payload = decode_access_token(token)

    assert payload["sub"] == "user-uuid-123"
    assert payload["role"] == "customer"
    assert "exp" in payload


def test_decode_access_token_rejects_expired_token() -> None:
    expired_token = create_access_token(
        subject="user-uuid-123",
        role="customer",
        expires_delta=timedelta(minutes=-5),
    )

    with pytest.raises(UnauthorizedError):
        decode_access_token(expired_token)


def test_decode_access_token_rejects_tampered_token() -> None:
    token = create_access_token(subject="user-uuid-123", role="customer")
    tampered = token[:-4] + "abcd"

    with pytest.raises(UnauthorizedError):
        decode_access_token(tampered)
