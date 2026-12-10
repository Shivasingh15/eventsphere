from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "EventSphere API"
    app_version: str = "1.0.0"
    database_url: str = (
        "postgresql+psycopg://eventsphere:eventsphere_secret@localhost:5432/eventsphere"
    )
    test_database_url: str = (
        "postgresql+psycopg://eventsphere:eventsphere_secret@localhost:5432/eventsphere_test"
    )
    jwt_secret_key: str = "dev-secret-key-change-in-production-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    seed_admin_email: str = "admin@eventsphere.io"
    seed_admin_password: str = "Admin@12345"
    seed_admin_name: str = "EventSphere Admin"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """Return parsed list of allowed CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
