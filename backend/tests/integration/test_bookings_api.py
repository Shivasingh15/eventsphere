import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.event import Event


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "EVT-BOOK-01",
    name: str = "Global AI Summit",
    ticket_price: str = "1000.00",
    seats_available: int = 10,
    days_offset: int = 10,
) -> dict:
    dt = (datetime.now(UTC) + timedelta(days=days_offset)).isoformat()
    resp = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": name,
            "description": "Flagship developer conference",
            "venue": "Bengaluru International Exhibition Centre",
            "category": "conference",
            "date_time": dt,
            "ticket_price": ticket_price,
            "seats_available": seats_available,
        },
        headers=admin_headers,
    )
    assert resp.status_code == 201
    return resp.json()


def test_book_tickets_success_decrements_seats_and_calculates_total(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, ticket_price="1250.50", seats_available=10)

    booking_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=customer_headers,
    )
    assert booking_resp.status_code == 201
    booking = booking_resp.json()
    assert booking["tickets"] == 3
    assert Decimal(str(booking["unit_price"])) == Decimal("1250.50")
    assert Decimal(str(booking["total_price"])) == Decimal("3751.50")
    assert booking["status"] == "confirmed"
    assert booking["booking_reference"].startswith("ESP-")
    assert booking["event"]["id"] == event["id"]

    event_after = client.get(f"/api/events/{event['id']}", headers=customer_headers).json()
    assert event_after["seats_available"] == 7


def test_book_tickets_rejects_excess_and_preserves_inventory(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=4)

    resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 5},
        headers=customer_headers,
    )
    assert resp.status_code == 400
    assert "seat" in resp.json()["detail"].lower()

    event_after = client.get(f"/api/events/{event['id']}", headers=customer_headers).json()
    assert event_after["seats_available"] == 4


def test_book_tickets_rejects_zero_negative_and_fractional(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=10)

    for bad_qty in (0, -2, 1.5, True):
        resp = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": bad_qty},
            headers=customer_headers,
        )
        assert resp.status_code == 422

    event_after = client.get(f"/api/events/{event['id']}", headers=customer_headers).json()
    assert event_after["seats_available"] == 10


def test_book_past_event_rejected(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    past_event = _create_event(client, admin_headers, event_code="EVT-PAST-BOOK", days_offset=-2)

    resp = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
        headers=customer_headers,
    )
    assert resp.status_code == 400
    assert "past" in resp.json()["detail"].lower() or "started" in resp.json()["detail"].lower()


def test_price_update_preserves_existing_booking_total(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, ticket_price="500.00", seats_available=20)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=customer_headers,
    ).json()
    assert Decimal(str(booking["total_price"])) == Decimal("1000.00")

    client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": "900.00"},
        headers=admin_headers,
    )

    my_bookings = client.get("/api/bookings/me", headers=customer_headers).json()
    assert len(my_bookings) == 1
    assert Decimal(str(my_bookings[0]["unit_price"])) == Decimal("500.00")
    assert Decimal(str(my_bookings[0]["total_price"])) == Decimal("1000.00")


def test_admin_add_seats_and_rbac(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=10)

    forbidden = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=customer_headers,
    )
    assert forbidden.status_code == 403

    added = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["seats_available"] == 35
    assert added.json()["total_seats"] == 35


def test_my_bookings_returns_only_authenticated_users_bookings(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
    second_customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=20)

    client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=customer_headers)
    client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=second_customer_headers,
    )

    first_list = client.get("/api/bookings/me", headers=customer_headers).json()
    second_list = client.get("/api/bookings/me", headers=second_customer_headers).json()

    assert len(first_list) == 1
    assert first_list[0]["tickets"] == 2
    assert len(second_list) == 1
    assert second_list[0]["tickets"] == 3


def test_cancel_booking_restores_seats_and_prevents_double_cancel(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=customer_headers,
    ).json()

    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=customer_headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert cancelled.json()["cancelled_at"] is not None

    event_after = client.get(f"/api/events/{event['id']}", headers=customer_headers).json()
    assert event_after["seats_available"] == 10

    double_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=customer_headers,
    )
    assert double_cancel.status_code == 400
    assert "already been cancelled" in double_cancel.json()["detail"].lower()


def test_cancel_other_users_booking_rejected_with_403(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
    second_customer_headers: dict[str, str],
) -> None:
    event = _create_event(client, admin_headers, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=customer_headers,
    ).json()

    other_resp = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=second_customer_headers,
    )
    assert other_resp.status_code == 403

    admin_resp = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=admin_headers,
    )
    assert admin_resp.status_code == 403


def test_cancel_booking_after_event_started_rejected(
    client: TestClient,
    db_session: Session,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    event_data = _create_event(client, admin_headers, seats_available=10, days_offset=2)
    booking = client.post(
        f"/api/events/{event_data['id']}/book",
        json={"tickets": 2},
        headers=customer_headers,
    ).json()

    # Simulate time advancing past the event start time
    event_row = db_session.get(Event, uuid.UUID(event_data["id"]))
    assert event_row is not None
    event_row.date_time = datetime.now(UTC) - timedelta(hours=1)
    db_session.commit()

    resp = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=customer_headers,
    )
    assert resp.status_code == 400
    assert "started" in resp.json()["detail"].lower()


def test_admin_stats_endpoint_reports_accurate_metrics(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    e1 = _create_event(
        client, admin_headers, event_code="EVT-ST-1", ticket_price="200.00", seats_available=10
    )
    e2 = _create_event(
        client, admin_headers, event_code="EVT-ST-2", ticket_price="500.00", seats_available=10
    )

    b1 = client.post(
        f"/api/events/{e1['id']}/book", json={"tickets": 3}, headers=customer_headers
    ).json()
    client.post(f"/api/events/{e2['id']}/book", json={"tickets": 2}, headers=customer_headers)
    client.post(f"/api/bookings/{b1['id']}/cancel", headers=customer_headers)

    forbidden = client.get("/api/admin/stats", headers=customer_headers)
    assert forbidden.status_code == 403

    stats = client.get("/api/admin/stats", headers=admin_headers)
    assert stats.status_code == 200
    data = stats.json()
    assert data["total_events"] == 2
    assert data["confirmed_bookings"] == 1
    assert data["cancelled_bookings"] == 1
    assert data["tickets_sold"] == 2
    assert data["total_seats_available"] == 18
    assert Decimal(str(data["total_revenue"])) == Decimal("1000.00")
    assert data["cancellation_rate"] == 50.0
