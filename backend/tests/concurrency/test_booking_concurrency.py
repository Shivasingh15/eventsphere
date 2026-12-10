import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import func, select

from app.core.security import hash_password
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User, UserRole
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.services.booking_service import BookingService
from tests.conftest import TestingSessionLocal


def test_concurrent_bookings_never_oversell_seats() -> None:
    """Verify PostgreSQL row-level locking prevents overbooking under concurrent requests."""
    setup_db = TestingSessionLocal()
    try:
        event = Event(
            event_code="EVT-CONC-01",
            name="Limited VIP Masterclass",
            description="Only 5 seats available",
            venue="Auditorium A",
            category="conference",
            date_time=datetime.now(UTC) + timedelta(days=5),
            ticket_price=Decimal("500.00"),
            seats_available=5,
            total_seats=5,
        )
        setup_db.add(event)
        users: list[User] = []
        for idx in range(10):
            user = User(
                full_name=f"Concurrent User {idx}",
                email=f"conc{idx}@eventsphere.io",
                hashed_password=hash_password("Password@123"),
                role=UserRole.CUSTOMER.value,
            )
            setup_db.add(user)
            users.append(user)
        setup_db.commit()
        event_id = event.id
        user_ids = [u.id for u in users]
    finally:
        setup_db.close()

    def attempt_booking(user_id: uuid.UUID) -> bool:
        session = TestingSessionLocal()
        try:
            service = BookingService(BookingRepository(session), EventRepository(session))
            user = session.get(User, user_id)
            assert user is not None
            service.book_tickets(user=user, event_id=event_id, tickets=2)
            return True
        except Exception:
            session.rollback()
            return False
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=10) as pool:
        outcomes = list(pool.map(attempt_booking, user_ids))

    succeeded = sum(1 for ok in outcomes if ok)
    assert succeeded == 2

    verify_db = TestingSessionLocal()
    try:
        refreshed_event = verify_db.get(Event, event_id)
        assert refreshed_event is not None
        assert refreshed_event.seats_available == 1

        total_tickets_booked = verify_db.scalar(
            select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                Booking.event_id == event_id,
                Booking.status == "confirmed",
            )
        )
        assert total_tickets_booked == 4
    finally:
        verify_db.close()
