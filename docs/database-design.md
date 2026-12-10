# EventSphere Database Design

EventSphere uses **PostgreSQL 16** with **SQLAlchemy 2.0** and **Alembic** migrations (`backend/alembic/versions/0001_initial_schema.py`).

## Tables

### `users`
- `id` (`UUID`, PK)
- `full_name` (`VARCHAR(120)`, NOT NULL)
- `email` (`VARCHAR(255)`, UNIQUE, INDEXED, NOT NULL)
- `hashed_password` (`VARCHAR(255)`, NOT NULL)
- `role` (`VARCHAR(20)`, NOT NULL — `customer` or `admin`)
- `created_at` (`TIMESTAMPTZ`, NOT NULL)

### `events`
- `id` (`UUID`, PK)
- `event_code` (`VARCHAR(64)`, UNIQUE, INDEXED, NOT NULL)
- `name` (`VARCHAR(200)`, INDEXED, NOT NULL)
- `description` (`TEXT`, NOT NULL)
- `venue` (`VARCHAR(200)`, INDEXED, NOT NULL)
- `category` (`VARCHAR(64)`, INDEXED, NOT NULL)
- `date_time` (`TIMESTAMPTZ`, INDEXED, NOT NULL)
- `ticket_price` (`NUMERIC(10, 2)`, CHECK `>= 0`, NOT NULL)
- `seats_available` (`INTEGER`, CHECK `>= 0`, NOT NULL)
- `total_seats` (`INTEGER`, CHECK `>= 0`, NOT NULL)
- `created_at`, `updated_at` (`TIMESTAMPTZ`, NOT NULL)

### `bookings`
- `id` (`UUID`, PK)
- `booking_reference` (`VARCHAR(32)`, UNIQUE, INDEXED, NOT NULL)
- `user_id` (`UUID`, FK -> `users.id` ON DELETE CASCADE, INDEXED, NOT NULL)
- `event_id` (`UUID`, FK -> `events.id` ON DELETE CASCADE, INDEXED, NOT NULL)
- `tickets` (`INTEGER`, CHECK `>= 1`, NOT NULL)
- `unit_price` (`NUMERIC(10, 2)`, CHECK `>= 0`, NOT NULL — snapshot at booking time)
- `total_price` (`NUMERIC(10, 2)`, CHECK `>= 0`, NOT NULL)
- `status` (`VARCHAR(20)`, NOT NULL — `confirmed` or `cancelled`)
- `booked_at` (`TIMESTAMPTZ`, NOT NULL)
- `cancelled_at` (`TIMESTAMPTZ`, NULLABLE)

## Deletion & Inventory Integrity Policy

- **Event Deletion Guard:** `EventService.delete_event` acquires a `FOR UPDATE` row lock on the event and rejects deletion with `409 Conflict` (`EVENT_HAS_CONFIRMED_BOOKINGS`) whenever at least one `confirmed` booking exists, preventing silent loss of active customer tickets.
- **Database Cascade Behavior:** `bookings.event_id` retains `ON DELETE CASCADE` for events with zero confirmed bookings (allowing clean admin cleanup of unused or fully cancelled events).
- **Inventory Consistency:** `EventService.update_event` acquires `SELECT ... FOR UPDATE` and recomputes `total_seats = confirmed_tickets + seats_available` whenever `seats_available` changes.
