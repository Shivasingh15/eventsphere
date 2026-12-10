import pytest
from pydantic import ValidationError

from app.schemas.booking import AddSeatsRequest, BookTicketsRequest


@pytest.mark.parametrize("bad_value", [0, -1, -100, 1.5, 2.0, True, False, "2", "abc"])
def test_book_tickets_request_rejects_invalid_quantities(bad_value: object) -> None:
    with pytest.raises(ValidationError):
        BookTicketsRequest(tickets=bad_value)  # type: ignore[arg-type]


def test_book_tickets_request_accepts_positive_integer() -> None:
    req = BookTicketsRequest(tickets=3)
    assert req.tickets == 3


@pytest.mark.parametrize("bad_value", [0, -5, 10.5, True, "50"])
def test_add_seats_request_rejects_invalid_quantities(bad_value: object) -> None:
    with pytest.raises(ValidationError):
        AddSeatsRequest(seats=bad_value)  # type: ignore[arg-type]


def test_add_seats_request_accepts_positive_integer() -> None:
    req = AddSeatsRequest(seats=25)
    assert req.seats == 25
