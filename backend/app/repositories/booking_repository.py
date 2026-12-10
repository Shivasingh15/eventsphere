import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event


class BookingRepository:
    """Data access layer for Booking records and aggregate metrics."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id_for_update(self, booking_id: uuid.UUID) -> Booking | None:
        """Fetch a booking row with a PostgreSQL FOR UPDATE lock."""
        return self.db.scalar(
            select(Booking).where(Booking.id == booking_id).with_for_update()
        )

    def get_by_id_with_event(self, booking_id: uuid.UUID) -> Booking | None:
        return self.db.scalar(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )

    def list_by_user(self, user_id: uuid.UUID) -> list[Booking]:
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def sum_confirmed_tickets_for_event(self, event_id: uuid.UUID) -> int:
        """Return total confirmed tickets currently held for an event."""
        total = self.db.scalar(
            select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED.value,
            )
        )
        return int(total or 0)

    def has_confirmed_bookings_for_event(self, event_id: uuid.UUID) -> bool:
        """Return True if at least one confirmed booking exists for an event."""
        count = self.db.scalar(
            select(func.count(Booking.id)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED.value,
            )
        )
        return bool(count and count > 0)

    def create(
        self,
        *,
        booking_reference: str,
        user_id: uuid.UUID,
        event_id: uuid.UUID,
        tickets: int,
        unit_price: Decimal,
        total_price: Decimal,
    ) -> Booking:
        booking = Booking(
            booking_reference=booking_reference,
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            unit_price=unit_price,
            total_price=total_price,
            status=BookingStatus.CONFIRMED.value,
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return self.get_by_id_with_event(booking.id) or booking

    def save(self, booking: Booking) -> Booking:
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return self.get_by_id_with_event(booking.id) or booking

    def get_admin_stats(self) -> dict[str, int | Decimal | float]:
        now = datetime.now(UTC)
        total_events = self.db.scalar(select(func.count(Event.id))) or 0
        upcoming_events = (
            self.db.scalar(select(func.count(Event.id)).where(Event.date_time > now)) or 0
        )
        total_seats_available = (
            self.db.scalar(select(func.coalesce(func.sum(Event.seats_available), 0))) or 0
        )

        total_bookings = self.db.scalar(select(func.count(Booking.id))) or 0
        confirmed_bookings = (
            self.db.scalar(
                select(func.count(Booking.id)).where(
                    Booking.status == BookingStatus.CONFIRMED.value
                )
            )
            or 0
        )
        cancelled_bookings = (
            self.db.scalar(
                select(func.count(Booking.id)).where(
                    Booking.status == BookingStatus.CANCELLED.value
                )
            )
            or 0
        )
        tickets_sold = (
            self.db.scalar(
                select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                    Booking.status == BookingStatus.CONFIRMED.value
                )
            )
            or 0
        )
        total_revenue = self.db.scalar(
            select(func.coalesce(func.sum(Booking.total_price), Decimal("0.00"))).where(
                Booking.status == BookingStatus.CONFIRMED.value
            )
        ) or Decimal("0.00")

        cancellation_rate = (
            round((cancelled_bookings / total_bookings) * 100, 2) if total_bookings > 0 else 0.0
        )

        return {
            "total_events": int(total_events),
            "upcoming_events": int(upcoming_events),
            "total_bookings": int(total_bookings),
            "confirmed_bookings": int(confirmed_bookings),
            "cancelled_bookings": int(cancelled_bookings),
            "tickets_sold": int(tickets_sold),
            "total_seats_available": int(total_seats_available),
            "cancellation_rate": cancellation_rate,
            "total_revenue": Decimal(total_revenue),
        }
