import uuid
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    get_booking_service,
    get_current_user,
    get_event_service,
    require_admin,
)
from app.models.user import User
from app.schemas.booking import AddSeatsRequest, BookingResponse, BookTicketsRequest
from app.schemas.event import EventCreate, EventResponse, EventUpdate
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Create a new event (Administrator only)."""
    event = event_service.create_event(payload)
    return EventResponse.model_validate(event)


@router.get("", response_model=list[EventResponse])
def list_events(
    include_past: bool = Query(default=False),
    _user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """List upcoming events (or all events if include_past=true)."""
    events = event_service.list_upcoming_events(include_past=include_past)
    return [EventResponse.model_validate(event) for event in events]


@router.get("/search", response_model=list[EventResponse])
def search_events(
    q: str | None = Query(default=None),
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=Decimal("0.00")),
    max_price: Decimal | None = Query(default=None, ge=Decimal("0.00")),
    include_past: bool = Query(default=False),
    sort_by: str = Query(default="date_asc"),
    _user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """Search and filter events by name, venue, category, date range, or price range."""
    events = event_service.search_events(
        q=q,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
        sort_by=sort_by,
    )
    return [EventResponse.model_validate(event) for event in events]


@router.get("/{event_id}", response_model=EventResponse)
def get_event(
    event_id: uuid.UUID,
    _user: User = Depends(get_current_user),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Fetch details of a single event by ID."""
    event = event_service.get_event(event_id)
    return EventResponse.model_validate(event)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: uuid.UUID,
    payload: EventUpdate,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Update event details (Administrator only)."""
    event = event_service.update_event(event_id, payload)
    return EventResponse.model_validate(event)


@router.delete("/{event_id}")
def delete_event(
    event_id: uuid.UUID,
    _admin: User = Depends(require_admin),
    event_service: EventService = Depends(get_event_service),
) -> dict[str, str]:
    """Delete an event (Administrator only)."""
    event_service.delete_event(event_id)
    return {"message": "Event deleted successfully."}


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: uuid.UUID,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    booking_service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Book one or more tickets for an upcoming event."""
    booking = booking_service.book_tickets(
        user=current_user,
        event_id=event_id,
        tickets=payload.tickets,
    )
    return BookingResponse.model_validate(booking)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_event_seats(
    event_id: uuid.UUID,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    booking_service: BookingService = Depends(get_booking_service),
) -> EventResponse:
    """Increase available seat capacity for an event (Administrator only)."""
    event = booking_service.add_seats(event_id=event_id, seats=payload.seats)
    return EventResponse.model_validate(event)
