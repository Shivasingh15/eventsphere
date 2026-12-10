import secrets
import uuid
from datetime import UTC, datetime

from app.core.exceptions import BusinessRuleError, ForbiddenError, NotFoundError
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository


class BookingService:
    """Transactional business logic for ticket booking, seat additions, and cancellations."""

    def __init__(
        self,
        booking_repo: BookingRepository,
        event_repo: EventRepository,
    ) -> None:
        self.booking_repo = booking_repo
        self.event_repo = event_repo

    def book_tickets(self, *, user: User, event_id: uuid.UUID, tickets: int) -> Booking:
        if tickets < 1:
            raise BusinessRuleError(
                "Ticket count must be at least 1.",
                code="INVALID_TICKET_COUNT",
            )

        event = self.event_repo.get_by_id_for_update(event_id)
        if event is None:
            raise NotFoundError("Event not found.", code="EVENT_NOT_FOUND")

        if event.date_time <= datetime.now(UTC):
            raise BusinessRuleError(
                "Cannot book tickets for an event that has already started or passed.",
                code="PAST_EVENT_BOOKING",
            )

        if tickets > event.seats_available:
            raise BusinessRuleError(
                f"Only {event.seats_available} seat(s) available for this event.",
                code="INSUFFICIENT_SEATS",
            )

        event.seats_available -= tickets
        event.updated_at = datetime.now(UTC)

        unit_price = event.ticket_price
        total_price = unit_price * tickets
        booking_ref = f"ESP-{secrets.token_hex(4).upper()}"

        return self.booking_repo.create(
            booking_reference=booking_ref,
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            unit_price=unit_price,
            total_price=total_price,
        )

    def add_seats(self, *, event_id: uuid.UUID, seats: int) -> Event:
        if seats < 1:
            raise BusinessRuleError(
                "Seats to add must be at least 1.",
                code="INVALID_SEAT_COUNT",
            )

        event = self.event_repo.get_by_id_for_update(event_id)
        if event is None:
            raise NotFoundError("Event not found.", code="EVENT_NOT_FOUND")

        event.seats_available += seats
        event.total_seats += seats
        event.updated_at = datetime.now(UTC)
        return self.event_repo.save(event)

    def list_my_bookings(self, user: User) -> list[Booking]:
        return self.booking_repo.list_by_user(user.id)

    def cancel_booking(self, *, user: User, booking_id: uuid.UUID) -> Booking:
        booking = self.booking_repo.get_by_id_for_update(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found.", code="BOOKING_NOT_FOUND")

        if booking.user_id != user.id:
            raise ForbiddenError(
                "Only the user who made this booking can cancel it.",
                code="NOT_BOOKING_OWNER",
            )

        if booking.status == BookingStatus.CANCELLED.value:
            raise BusinessRuleError(
                "This booking has already been cancelled.",
                code="ALREADY_CANCELLED",
            )

        event = self.event_repo.get_by_id_for_update(booking.event_id)
        if event is None:
            raise NotFoundError("Associated event not found.", code="EVENT_NOT_FOUND")

        if event.date_time <= datetime.now(UTC):
            raise BusinessRuleError(
                "Bookings cannot be cancelled after the event has started.",
                code="EVENT_ALREADY_STARTED",
            )

        booking.status = BookingStatus.CANCELLED.value
        booking.cancelled_at = datetime.now(UTC)
        event.seats_available += booking.tickets
        event.updated_at = datetime.now(UTC)
        return self.booking_repo.save(booking)
