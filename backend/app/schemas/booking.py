import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def _reject_bool(value: int) -> int:
    if isinstance(value, bool):
        raise ValueError("Value must be an integer, not a boolean.")
    return value


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: StrictInt = Field(..., ge=1)

    @field_validator("tickets")
    @classmethod
    def ensure_whole_number(cls, value: StrictInt) -> int:
        return _reject_bool(value)


class AddSeatsRequest(BaseModel):
    """Payload for adding extra seat inventory to an event."""

    seats: StrictInt = Field(..., ge=1)

    @field_validator("seats")
    @classmethod
    def ensure_whole_number(cls, value: StrictInt) -> int:
        return _reject_bool(value)


class BookingEventSummary(BaseModel):
    """Compact event details embedded in booking responses."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal


class BookingResponse(BaseModel):
    """Booking record returned to the owning customer."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    booking_reference: str
    user_id: uuid.UUID
    event_id: uuid.UUID
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    status: str
    booked_at: datetime
    cancelled_at: datetime | None
    event: BookingEventSummary


class AdminStatsResponse(BaseModel):
    """Aggregated operational and revenue metrics for administrators."""

    total_events: int
    upcoming_events: int
    total_bookings: int
    confirmed_bookings: int
    cancelled_bookings: int
    tickets_sold: int
    total_seats_available: int
    cancellation_rate: float
    total_revenue: Decimal
