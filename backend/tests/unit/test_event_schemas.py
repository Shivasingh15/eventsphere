from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError

from app.schemas.event import EventCreate


def test_event_create_rejects_negative_price_and_negative_seats() -> None:
    future = datetime.now(UTC) + timedelta(days=5)

    with pytest.raises(ValidationError):
        EventCreate(
            event_code="EVT-NEG-1",
            name="Bad Price Event",
            venue="Main Hall",
            category="concert",
            date_time=future,
            ticket_price="-10.00",
            seats_available=50,
        )

    with pytest.raises(ValidationError):
        EventCreate(
            event_code="EVT-NEG-2",
            name="Bad Seats Event",
            venue="Main Hall",
            category="concert",
            date_time=future,
            ticket_price="100.00",
            seats_available=-1,
        )


def test_event_create_normalizes_event_code_and_category() -> None:
    future = datetime.now(UTC) + timedelta(days=5)
    schema = EventCreate(
        event_code="  evt-norm-01 ",
        name="  Clean Tech Conf ",
        venue="  Tech Park ",
        category=" Conference ",
        date_time=future,
        ticket_price="499.50",
        seats_available=100,
    )

    assert schema.event_code == "EVT-NORM-01"
    assert schema.name == "Clean Tech Conf"
    assert schema.venue == "Tech Park"
    assert schema.category == "conference"
