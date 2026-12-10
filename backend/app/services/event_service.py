import uuid
from datetime import UTC, datetime
from decimal import Decimal

from app.core.exceptions import ConflictError, NotFoundError
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.schemas.event import EventCreate, EventUpdate


class EventService:
    """Business logic for event catalog management and search."""

    def __init__(self, event_repo: EventRepository) -> None:
        self.event_repo = event_repo

    def create_event(self, payload: EventCreate) -> Event:
        existing = self.event_repo.get_by_code(payload.event_code)
        if existing is not None:
            raise ConflictError(
                f"An event with event code '{payload.event_code}' already exists.",
                code="DUPLICATE_EVENT_CODE",
            )
        return self.event_repo.create(
            event_code=payload.event_code,
            name=payload.name,
            description=payload.description,
            venue=payload.venue,
            category=payload.category,
            date_time=payload.date_time,
            ticket_price=payload.ticket_price,
            seats_available=payload.seats_available,
        )

    def list_upcoming_events(self, include_past: bool = False) -> list[Event]:
        if include_past:
            return self.event_repo.list_all()
        return self.event_repo.list_upcoming()

    def search_events(
        self,
        *,
        q: str | None = None,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        include_past: bool = False,
        sort_by: str = "date_asc",
    ) -> list[Event]:
        norm_start = _normalize_filter_dt(start_date)
        norm_end = _normalize_filter_dt(end_date)
        return self.event_repo.search(
            q=q,
            name=name,
            venue=venue,
            category=category,
            start_date=norm_start,
            end_date=norm_end,
            min_price=min_price,
            max_price=max_price,
            include_past=include_past,
            sort_by=sort_by,
        )

    def get_event(self, event_id: uuid.UUID) -> Event:
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.", code="EVENT_NOT_FOUND")
        return event

    def update_event(self, event_id: uuid.UUID, payload: EventUpdate) -> Event:
        event = self.get_event(event_id)
        updates = payload.model_dump(exclude_unset=True)

        if "event_code" in updates and updates["event_code"] is not None:
            existing = self.event_repo.get_by_code(updates["event_code"])
            if existing is not None and existing.id != event.id:
                raise ConflictError(
                    f"An event with event code '{updates['event_code']}' already exists.",
                    code="DUPLICATE_EVENT_CODE",
                )

        for field, value in updates.items():
            if value is not None:
                setattr(event, field, value)

        if event.seats_available > event.total_seats:
            event.total_seats = event.seats_available

        event.updated_at = datetime.now(UTC)
        return self.event_repo.save(event)

    def delete_event(self, event_id: uuid.UUID) -> None:
        event = self.get_event(event_id)
        self.event_repo.delete(event)


def _normalize_filter_dt(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)
