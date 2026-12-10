import uuid
from datetime import UTC, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def _ensure_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def _clean_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be blank.")
    return cleaned


class EventCreate(BaseModel):
    """Payload for creating a new event."""

    event_code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    venue: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=64)
    date_time: datetime
    ticket_price: Decimal = Field(..., ge=Decimal("0.00"), decimal_places=2)
    seats_available: StrictInt = Field(..., ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        return _clean_non_empty(value, "Event code").upper()

    @field_validator("name", "venue")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return _clean_non_empty(value, "Field")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        return _clean_non_empty(value, "Category").lower()

    @field_validator("description")
    @classmethod
    def strip_description(cls, value: str) -> str:
        return value.strip()

    @field_validator("date_time")
    @classmethod
    def normalize_date_time(cls, value: datetime) -> datetime:
        return _ensure_utc(value)


class EventUpdate(BaseModel):
    """Payload for updating an existing event."""

    event_code: str | None = Field(default=None, min_length=2, max_length=64)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=64)
    date_time: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=Decimal("0.00"), decimal_places=2)
    seats_available: StrictInt | None = Field(default=None, ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str | None) -> str | None:
        return None if value is None else _clean_non_empty(value, "Event code").upper()

    @field_validator("name", "venue")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        return None if value is None else _clean_non_empty(value, "Field")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str | None) -> str | None:
        return None if value is None else _clean_non_empty(value, "Category").lower()

    @field_validator("description")
    @classmethod
    def strip_description(cls, value: str | None) -> str | None:
        return None if value is None else value.strip()

    @field_validator("date_time")
    @classmethod
    def normalize_date_time(cls, value: datetime | None) -> datetime | None:
        return None if value is None else _ensure_utc(value)


class EventResponse(BaseModel):
    """Public event representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    description: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal
    seats_available: int
    total_seats: int
    created_at: datetime
    updated_at: datetime
