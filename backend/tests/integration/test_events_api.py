from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient


def _future_iso(days: int = 10) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 3) -> str:
    return (datetime.now(UTC) - timedelta(days=days)).isoformat()


def _sample_event_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "event_code": "EVT-ROCK-001",
        "name": "Midnight Echoes Live",
        "description": "An electrifying stadium rock concert under the stars.",
        "venue": "DY Patil Stadium, Mumbai",
        "category": "concert",
        "date_time": _future_iso(15),
        "ticket_price": "1499.00",
        "seats_available": 250,
    }
    payload.update(overrides)
    return payload


def test_admin_can_create_event(client: TestClient, admin_headers: dict[str, str]) -> None:
    response = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers)

    assert response.status_code == 201
    data = response.json()
    assert data["event_code"] == "EVT-ROCK-001"
    assert data["name"] == "Midnight Echoes Live"
    assert data["venue"] == "DY Patil Stadium, Mumbai"
    assert data["category"] == "concert"
    assert float(data["ticket_price"]) == 1499.00
    assert data["seats_available"] == 250
    assert data["total_seats"] == 250
    assert "id" in data


def test_customer_cannot_create_update_or_delete_event(
    client: TestClient,
    customer_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    create_resp = client.post("/api/events", json=_sample_event_payload(), headers=customer_headers)
    assert create_resp.status_code == 403

    created = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers)
    event_id = created.json()["id"]

    update_resp = client.put(
        f"/api/events/{event_id}",
        json={"name": "Hacked Title"},
        headers=customer_headers,
    )
    assert update_resp.status_code == 403

    delete_resp = client.delete(f"/api/events/{event_id}", headers=customer_headers)
    assert delete_resp.status_code == 403


def test_unauthenticated_cannot_access_events(client: TestClient) -> None:
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=_sample_event_payload()).status_code == 401


def test_duplicate_event_code_rejected_case_insensitively(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    first = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="evt-rock-001", name="Duplicate Event"),
        headers=admin_headers,
    )
    assert duplicate.status_code == 409
    assert "event code" in duplicate.json()["detail"].lower()


def test_list_upcoming_events_excludes_past_events(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-PAST-01",
            name="Past Conference",
            date_time=_past_iso(2),
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-SOON-01",
            name="Soon Summit",
            date_time=_future_iso(5),
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-LATER-01",
            name="Later Festival",
            date_time=_future_iso(20),
        ),
        headers=admin_headers,
    )

    response = client.get("/api/events", headers=customer_headers)
    assert response.status_code == 200
    events = response.json()
    codes = [ev["event_code"] for ev in events]
    assert codes == ["EVT-SOON-01", "EVT-LATER-01"]


def test_search_events_by_name_venue_category_date_and_price(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    d1 = _future_iso(5)
    d2 = _future_iso(12)
    d3 = _future_iso(25)

    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-TECH-01",
            name="PyCon India",
            venue="NIMHANS Convention, Bengaluru",
            category="conference",
            date_time=d1,
            ticket_price="750.00",
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-SPT-01",
            name="Champions League Final",
            venue="Wankhede Stadium, Mumbai",
            category="sports",
            date_time=d2,
            ticket_price="2500.00",
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="EVT-THT-01",
            name="Hamlet Reimagined",
            venue="Prithvi Theatre, Mumbai",
            category="theatre",
            date_time=d3,
            ticket_price="450.00",
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search?name=pycon", headers=customer_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["EVT-TECH-01"]

    by_venue = client.get("/api/events/search?venue=Mumbai", headers=customer_headers)
    assert len(by_venue.json()) == 2

    by_category = client.get("/api/events/search?category=sports", headers=customer_headers)
    assert [e["event_code"] for e in by_category.json()] == ["EVT-SPT-01"]

    by_price = client.get(
        "/api/events/search?min_price=400&max_price=1000",
        headers=customer_headers,
    )
    assert {e["event_code"] for e in by_price.json()} == {"EVT-TECH-01", "EVT-THT-01"}

    start_window = (datetime.now(UTC) + timedelta(days=10)).isoformat()
    end_window = (datetime.now(UTC) + timedelta(days=15)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"start_date": start_window, "end_date": end_window},
        headers=customer_headers,
    )
    assert [e["event_code"] for e in by_date.json()] == ["EVT-SPT-01"]


def test_update_event_allows_same_code_and_rejects_conflicting_code(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    e1 = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-ONE", name="Event One"),
        headers=admin_headers,
    ).json()
    client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-TWO", name="Event Two"),
        headers=admin_headers,
    )

    same_code_update = client.put(
        f"/api/events/{e1['id']}",
        json={"event_code": "EVT-ONE", "name": "Event One Updated", "ticket_price": "1999.00"},
        headers=admin_headers,
    )
    assert same_code_update.status_code == 200
    assert same_code_update.json()["name"] == "Event One Updated"
    assert float(same_code_update.json()["ticket_price"]) == 1999.00

    conflicting_update = client.put(
        f"/api/events/{e1['id']}",
        json={"event_code": "evt-two"},
        headers=admin_headers,
    )
    assert conflicting_update.status_code == 409


def test_get_event_by_id_and_delete_event(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    created = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers).json()
    event_id = created["id"]

    fetched = client.get(f"/api/events/{event_id}", headers=customer_headers)
    assert fetched.status_code == 200
    assert fetched.json()["id"] == event_id

    deleted = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert deleted.status_code == 200

    after_delete = client.get(f"/api/events/{event_id}", headers=customer_headers)
    assert after_delete.status_code == 404
