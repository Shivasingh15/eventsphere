import uuid
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient


def test_search_with_general_query_sorting_and_past_toggle(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    client.post(
        "/api/events",
        json={
            "event_code": "EVT-SRT-1",
            "name": "Budget Comedy Night",
            "description": "Standup show",
            "venue": "Pune Comedy Club",
            "category": "theatre",
            "date_time": (datetime.now(UTC) + timedelta(days=8)).isoformat(),
            "ticket_price": "299.00",
            "seats_available": 50,
        },
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json={
            "event_code": "EVT-SRT-2",
            "name": "Premium Jazz Gala",
            "description": "Live jazz",
            "venue": "Mumbai Opera House",
            "category": "concert",
            "date_time": (datetime.now(UTC) + timedelta(days=4)).isoformat(),
            "ticket_price": "2999.00",
            "seats_available": 150,
        },
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json={
            "event_code": "EVT-SRT-OLD",
            "name": "Archived Jazz Night",
            "description": "Past show",
            "venue": "Mumbai Club",
            "category": "concert",
            "date_time": (datetime.now(UTC) - timedelta(days=4)).isoformat(),
            "ticket_price": "499.00",
            "seats_available": 10,
        },
        headers=admin_headers,
    )

    q_match = client.get("/api/events/search?q=jazz", headers=customer_headers)
    assert [e["event_code"] for e in q_match.json()] == ["EVT-SRT-2"]

    with_past = client.get(
        "/api/events/search?q=jazz&include_past=true",
        headers=customer_headers,
    )
    assert len(with_past.json()) == 2

    price_desc = client.get(
        "/api/events/search?sort_by=price_desc",
        headers=customer_headers,
    )
    assert [e["event_code"] for e in price_desc.json()] == ["EVT-SRT-2", "EVT-SRT-1"]

    seats_desc = client.get(
        "/api/events/search?sort_by=seats_desc",
        headers=customer_headers,
    )
    assert [e["event_code"] for e in seats_desc.json()] == ["EVT-SRT-2", "EVT-SRT-1"]


def test_not_found_paths_return_404_with_structured_error(
    client: TestClient,
    admin_headers: dict[str, str],
    customer_headers: dict[str, str],
) -> None:
    missing_id = str(uuid.uuid4())

    assert client.get(f"/api/events/{missing_id}", headers=customer_headers).status_code == 404
    assert (
        client.put(
            f"/api/events/{missing_id}",
            json={"name": "Missing"},
            headers=admin_headers,
        ).status_code
        == 404
    )
    assert client.delete(f"/api/events/{missing_id}", headers=admin_headers).status_code == 404
    assert (
        client.post(
            f"/api/events/{missing_id}/book",
            json={"tickets": 1},
            headers=customer_headers,
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/events/{missing_id}/add-seats",
            json={"seats": 5},
            headers=admin_headers,
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/bookings/{missing_id}/cancel",
            headers=customer_headers,
        ).status_code
        == 404
    )


def test_admin_stats_on_empty_database_returns_zeros(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    resp = client.get("/api/admin/stats", headers=admin_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_events"] == 0
    assert data["confirmed_bookings"] == 0
    assert data["cancellation_rate"] == 0.0
    assert float(data["total_revenue"]) == 0.0
