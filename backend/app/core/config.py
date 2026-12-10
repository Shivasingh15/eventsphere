from functools import lru_cache

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_JWT_DEFAULT = "dev-secret-key-change-in-production-at-least-32-chars"
_EXAMPLE_JWT_DEFAULT = "change-this-to-a-long-random-secret-key-in-production"
_DEV_ADMIN_PASSWORD_DEFAULT = "Admin@12345"


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "EventSphere API"
    app_version: str = "1.0.0"
    environment: str = "development"
    database_url: str = (
        "postgresql+psycopg://eventsphere:eventsphere_secret@localhost:5432/eventsphere"
    )
    test_database_url: str = (
        "postgresql+psycopg://eventsphere:eventsphere_secret@localhost:5432/eventsphere_test"
    )
    jwt_secret_key: str = _DEV_JWT_DEFAULT
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    seed_admin_email: str = "admin@eventsphere.io"
    seed_admin_password: str = _DEV_ADMIN_PASSWORD_DEFAULT
    seed_admin_name: str = "EventSphere Admin"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("environment")
    @classmethod
    def normalize_environment(cls, value: str) -> str:
        return value.strip().lower() or "development"

    @property
    def is_development(self) -> bool:
        """Return True when running in development or automated test environments."""
        return self.environment in {"development", "dev", "test"}

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        """Enforce strong, non-default JWT and admin secrets outside development/test."""
        if not self.is_development:
            if (
                self.jwt_secret_key in {_DEV_JWT_DEFAULT, _EXAMPLE_JWT_DEFAULT}
                or len(self.jwt_secret_key) < 32
            ):
                raise ValueError(
                    "JWT_SECRET_KEY must be explicitly set to a strong >=32-char secret "
                    "outside development environments."
                )
            if (
                self.seed_admin_password == _DEV_ADMIN_PASSWORD_DEFAULT
                or len(self.seed_admin_password) < 12
            ):
                raise ValueError(
                    "Default demo admin credentials are restricted to development environments."
                )
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        """Return parsed list of allowed CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
