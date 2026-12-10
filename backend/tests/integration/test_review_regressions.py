from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.core.exceptions import ConflictError
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.event import EventCreate, EventUpdate
from app.services.event_service import EventService
from tests.conftest import TestingSessionLocal


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "EVT-REV-01",
    seats_available: int = 100,
) -> dict:
    resp = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": "Review Verification Summit",
            "description": "Event for inventory and integrity regression testing",
            "venue": "Convention Center, Pune",
            "category": "conference",
            "date_time": (datetime.now(UTC) + timedelta(days=12)).isoformat(),
            "ticket_price": "1000.00",
            "seats_available": seats_available,
        },
        headers=admin_headers,
    )
    assert resp.status_code == 201
    return resp.json()


def test_admin_update_seats_keeps_total_seats_consistent_with_confirmed_bookings(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, event_code="EVT-INV-01", seats_available=100)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 20},
        headers=customer_headers,
    )
    assert booking.status_code == 201

    # Increase available seats from 80 to 90 -> total_seats must become 20 + 90 = 110
    increased = client.put(
        f"/api/events/{event['id']}",
        json={"seats_available": 90},
        headers=admin_headers,
    )
    assert increased.status_code == 200
    assert increased.json()["seats_available"] == 90
    assert increased.json()["total_seats"] == 110

    # Decrease available seats from 90 to 50 -> total_seats must become 20 + 50 = 70
    decreased = client.put(
        f"/api/events/{event['id']}",
        json={"seats_available": 50},
        headers=admin_headers,
    )
    assert decreased.status_code == 200
    assert decreased.json()["seats_available"] == 50
    assert decreased.json()["total_seats"] == 70


def test_event_service_handles_integrity_error_as_conflict_on_create_and_update() -> None:
    mock_repo = MagicMock(spec=EventRepository)
    mock_repo.db = MagicMock()
    mock_repo.get_by_code.return_value = None
    mock_repo.create.side_effect = IntegrityError("INSERT", {}, Exception("duplicate key"))
    mock_booking_repo = MagicMock(spec=BookingRepository)

    service = EventService(mock_repo, mock_booking_repo)
    payload = EventCreate(
        event_code="EVT-RACE-1",
        name="Race Event",
        description="Race",
        venue="Hall",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("500.00"),
        seats_available=20,
    )

    with pytest.raises(ConflictError):
        service.create_event(payload)

    existing_event = Event(
        event_code="EVT-ORIG-1",
        name="Original",
        description="Desc",
        venue="Hall",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("500.00"),
        seats_available=20,
        total_seats=20,
    )
    mock_repo.get_by_id_for_update.return_value = existing_event
    mock_repo.save.side_effect = IntegrityError("UPDATE", {}, Exception("duplicate key"))

    with pytest.raises(ConflictError):
        service.update_event(existing_event.id, EventUpdate(event_code="EVT-RACE-1"))


def test_concurrent_duplicate_event_code_creation_returns_clean_conflict() -> None:
    def create_attempt(idx: int) -> str:
        session = TestingSessionLocal()
        try:
            service = EventService(EventRepository(session), BookingRepository(session))
            service.create_event(
                EventCreate(
                    event_code="EVT-CONC-CODE",
                    name=f"Concurrent Event {idx}",
                    description="Testing unique constraint race",
                    venue="Main Arena",
                    category="conference",
                    date_time=datetime.now(UTC) + timedelta(days=7),
                    ticket_price=Decimal("750.00"),
                    seats_available=50,
                )
            )
            return "created"
        except ConflictError:
            return "conflict"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(create_attempt, range(6)))

    assert results.count("created") == 1
    assert results.count("conflict") == 5


def test_delete_event_rejected_when_confirmed_bookings_exist_and_allowed_after_cancel(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, event_code="EVT-DEL-GUARD", seats_available=10)
    booking_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=customer_headers,
    )
    assert booking_resp.status_code == 201
    booking_id = booking_resp.json()["id"]

    blocked_delete = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert blocked_delete.status_code == 409
    assert "confirmed booking" in blocked_delete.json()["detail"].lower()

    # After customer cancels the active booking, event can be deleted cleanly
    cancel_resp = client.post(f"/api/bookings/{booking_id}/cancel", headers=customer_headers)
    assert cancel_resp.status_code == 200

    allowed_delete = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert allowed_delete.status_code == 200


def test_concurrent_admin_inventory_update_maintains_seat_invariant() -> None:
    setup_db = TestingSessionLocal()
    try:
        event = Event(
            event_code="EVT-LOCK-UPD",
            name="Locked Inventory Event",
            description="Concurrency test between update and booking",
            venue="Auditorium",
            category="conference",
            date_time=datetime.now(UTC) + timedelta(days=5),
            ticket_price=Decimal("400.00"),
            seats_available=30,
            total_seats=30,
        )
        setup_db.add(event)
        setup_db.commit()
        event_id = event.id
    finally:
        setup_db.close()

    def run_update(new_seats: int) -> None:
        session = TestingSessionLocal()
        try:
            service = EventService(EventRepository(session), BookingRepository(session))
            service.update_event(event_id, EventUpdate(seats_available=new_seats))
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(run_update, [40, 25, 55, 35]))

    verify_db = TestingSessionLocal()
    try:
        refreshed = verify_db.get(Event, event_id)
        assert refreshed is not None
        confirmed = verify_db.scalar(
            select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED.value,
            )
        )
        assert refreshed.total_seats == int(confirmed or 0) + refreshed.seats_available
    finally:
        verify_db.close()
