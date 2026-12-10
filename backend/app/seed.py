from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models.event import Event
from app.models.user import User, UserRole


def seed_database(db: Session) -> None:
    """Idempotently seed demo admin, demo customer, and curated sample events."""
    settings = get_settings()
    if not settings.is_development:
        raise RuntimeError(
            "Demo database seeding is restricted to development and test environments."
        )

    admin_email = settings.seed_admin_email.strip().lower()
    if db.scalar(select(User).where(User.email == admin_email)) is None:
        db.add(
            User(
                full_name=settings.seed_admin_name,
                email=admin_email,
                hashed_password=hash_password(settings.seed_admin_password),
                role=UserRole.ADMIN.value,
            )
        )

    customer_email = "alex@eventsphere.io"
    if db.scalar(select(User).where(User.email == customer_email)) is None:
        db.add(
            User(
                full_name="Alex Rivera",
                email=customer_email,
                hashed_password=hash_password("Customer@123"),
                role=UserRole.CUSTOMER.value,
            )
        )

    now = datetime.now(UTC)
    sample_events = [
        {
            "event_code": "ESP-CONF-2027",
            "name": "DevCraft India Summit 2027",
            "description": (
                "Two days of software craftsmanship, XP, TDD workshops, and AI-augmented "
                "engineering talks with industry practitioners."
            ),
            "venue": "Sheraton Grand Convention Center, Pune",
            "category": "conference",
            "date_time": now + timedelta(days=14),
            "ticket_price": Decimal("2499.00"),
            "seats_available": 180,
            "total_seats": 180,
        },
        {
            "event_code": "ESP-CONC-2027",
            "name": "Aurora Symphony Under the Stars",
            "description": (
                "An open-air orchestral and electronic fusion experience featuring live "
                "projection mapping and acoustic arrangements."
            ),
            "venue": "Jio World Garden, Mumbai",
            "category": "concert",
            "date_time": now + timedelta(days=21),
            "ticket_price": Decimal("1799.00"),
            "seats_available": 420,
            "total_seats": 420,
        },
        {
            "event_code": "ESP-SPRT-2027",
            "name": "Premier T20 Floodlight Clash",
            "description": (
                "High-voltage stadium cricket showdown with curated fan zones and "
                "instant digital gate entry."
            ),
            "venue": "M. Chinnaswamy Stadium, Bengaluru",
            "category": "sports",
            "date_time": now + timedelta(days=9),
            "ticket_price": Decimal("1250.00"),
            "seats_available": 42,
            "total_seats": 42,
        },
        {
            "event_code": "ESP-THTR-2027",
            "name": "The Glass Menagerie — Contemporary Revival",
            "description": (
                "Acclaimed stage production blending minimalist lighting design with "
                "intimate live chamber score."
            ),
            "venue": "Prithvi Theatre, Mumbai",
            "category": "theatre",
            "date_time": now + timedelta(days=18),
            "ticket_price": Decimal("850.00"),
            "seats_available": 95,
            "total_seats": 95,
        },
        {
            "event_code": "ESP-WORK-2027",
            "name": "Full-Stack TDD & Clean Architecture Lab",
            "description": (
                "Hands-on intensive covering Red-Green-Refactor workflows, PostgreSQL "
                "concurrency, and resilient React UI patterns."
            ),
            "venue": "T-Hub Innovation Campus, Hyderabad",
            "category": "conference",
            "date_time": now + timedelta(days=30),
            "ticket_price": Decimal("1499.00"),
            "seats_available": 60,
            "total_seats": 60,
        },
        {
            "event_code": "ESP-SOLD-2027",
            "name": "Indie Acoustic Rooftop Session",
            "description": (
                "Limited-capacity sunset acoustic showcase featuring independent "
                "singer-songwriters."
            ),
            "venue": "Skyline Terrace, Ahmedabad",
            "category": "concert",
            "date_time": now + timedelta(days=7),
            "ticket_price": Decimal("699.00"),
            "seats_available": 0,
            "total_seats": 80,
        },
    ]

    for item in sample_events:
        exists = db.scalar(
            select(Event).where(func.upper(Event.event_code) == item["event_code"])
        )
        if exists is None:
            db.add(Event(**item))

    db.commit()


def main() -> None:
    with SessionLocal() as session:
        seed_database(session)
        print("EventSphere database seeded successfully.")


if __name__ == "__main__":
    main()
