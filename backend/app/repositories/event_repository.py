import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.event import Event


class EventRepository:
    """Data access layer for Event queries, filtering, and persistence."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, event_id: uuid.UUID) -> Event | None:
        return self.db.scalar(select(Event).where(Event.id == event_id))

    def get_by_id_for_update(self, event_id: uuid.UUID) -> Event | None:
        """Fetch an event row with a PostgreSQL FOR UPDATE lock for atomic seat updates."""
        return self.db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )

    def get_by_code(self, event_code: str) -> Event | None:
        normalized = event_code.strip().upper()
        return self.db.scalar(
            select(Event).where(func.upper(Event.event_code) == normalized)
        )

    def list_upcoming(self) -> list[Event]:
        now = datetime.now(UTC)
        stmt = select(Event).where(Event.date_time > now).order_by(Event.date_time.asc())
        return list(self.db.scalars(stmt).all())

    def list_all(self) -> list[Event]:
        stmt = select(Event).order_by(Event.date_time.asc())
        return list(self.db.scalars(stmt).all())

    def search(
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
        stmt = select(Event)
        if not include_past:
            stmt = stmt.where(Event.date_time > datetime.now(UTC))

        if q:
            pattern = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    Event.name.ilike(pattern),
                    Event.venue.ilike(pattern),
                    Event.event_code.ilike(pattern),
                    Event.category.ilike(pattern),
                )
            )
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(func.lower(Event.category) == category.strip().lower())
        if start_date is not None:
            stmt = stmt.where(Event.date_time >= start_date)
        if end_date is not None:
            stmt = stmt.where(Event.date_time <= end_date)
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        order_map = {
            "date_asc": Event.date_time.asc(),
            "date_desc": Event.date_time.desc(),
            "price_asc": Event.ticket_price.asc(),
            "price_desc": Event.ticket_price.desc(),
            "seats_desc": Event.seats_available.desc(),
        }
        stmt = stmt.order_by(order_map.get(sort_by, Event.date_time.asc()))
        return list(self.db.scalars(stmt).all())

    def create(
        self,
        *,
        event_code: str,
        name: str,
        description: str,
        venue: str,
        category: str,
        date_time: datetime,
        ticket_price: Decimal,
        seats_available: int,
    ) -> Event:
        event = Event(
            event_code=event_code,
            name=name,
            description=description,
            venue=venue,
            category=category,
            date_time=date_time,
            ticket_price=ticket_price,
            seats_available=seats_available,
            total_seats=seats_available,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def save(self, event: Event) -> Event:
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.commit()
