from unittest.mock import patch

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.seed import seed_database


def test_production_environment_rejects_default_jwt_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(environment="production")


def test_production_environment_rejects_example_placeholder_and_short_jwt_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            jwt_secret_key="change-this-to-a-long-random-secret-key-in-production",
            seed_admin_password="ProdOnlyAdminPassword!999",
        )

    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            jwt_secret_key="too-short-secret",
            seed_admin_password="ProdOnlyAdminPassword!999",
        )


def test_production_environment_rejects_default_demo_admin_password() -> None:
    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            jwt_secret_key="prod-super-strong-jwt-signing-secret-key-64-chars-long-123456",
            seed_admin_password="Admin@12345",
        )


def test_production_environment_accepts_explicit_strong_secrets() -> None:
    cfg = Settings(
        environment="production",
        jwt_secret_key="prod-super-strong-jwt-signing-secret-key-64-chars-long-123456",
        seed_admin_password="ProdOnlyAdminPassword!999",
    )
    assert cfg.is_development is False


def test_seed_database_refuses_to_seed_demo_accounts_in_production(
    db_session: Session,
) -> None:
    prod_settings = Settings(
        environment="production",
        jwt_secret_key="prod-super-strong-jwt-signing-secret-key-64-chars-long-123456",
        seed_admin_password="ProdOnlyAdminPassword!999",
    )
    with (
        patch("app.seed.get_settings", return_value=prod_settings),
        pytest.raises(RuntimeError, match="development"),
    ):
        seed_database(db_session)
