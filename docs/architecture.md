# EventSphere Architecture

EventSphere follows a **modular layered architecture** separating HTTP transport, validation, business logic, persistence, and presentation.

## Backend Layers (`backend/app/`)

1. **API Layer (`app/api/`):** FastAPI routers (`auth.py`, `events.py`, `bookings.py`, `admin.py`) and dependency injection guards (`deps.py`: `get_current_user`, `require_admin`).
2. **Schema Layer (`app/schemas/`):** Pydantic v2 models enforcing `StrictInt` whole-number validation, `Decimal` monetary precision, string normalization, and response serialization.
3. **Service Layer (`app/services/`):** Domain business rules (`AuthService`, `EventService`, `BookingService`, `AdminService`) independent of HTTP details.
4. **Repository Layer (`app/repositories/`):** SQLAlchemy 2.0 data access (`UserRepository`, `EventRepository`, `BookingRepository`), including PostgreSQL `SELECT ... FOR UPDATE` row-level locking for concurrency-safe inventory updates.
5. **Models & Database (`app/models/`, `app/database/`):** PostgreSQL-backed ORM entities (`User`, `Event`, `Booking`) managed via Alembic migrations.
6. **Core Cross-Cutting (`app/core/`):** Environment configuration (`config.py`), `bcrypt` + `PyJWT` security (`security.py`), and structured domain exceptions (`exceptions.py`).

## Frontend Layers (`frontend/src/`)

1. **Pages (`pages/`):** Route-level views (`AuthPage`, `EventsPage`, `MyBookingsPage`, `AdminDashboardPage`).
2. **Components (`components/`):** Reusable UI building blocks (`Navbar`, `EventCard`, `SearchFilterBar`, `BookingModal`, `AdminEventModal`, `AddSeatsModal`, `ConfirmDialog`).
3. **State & Services (`context/`, `services/`):** `AuthContext` (JWT persistence and hydration), `ToastContext`, and typed REST client (`api.ts`).
